import React, { useState, useEffect, useRef, useCallback } from 'react';
import { wsUrl } from '../config/api';
import {
  X,
  Mic,
  MicOff,
  Radio,
  Sparkles,
  Zap,
  Volume2,
  Square,
  Send
} from 'lucide-react';

const VOICE_OPTIONS = [
  { id: 'neerja', label: 'Neerja (en-IN)', lang: 'en-IN' },
  { id: 'prabhat', label: 'Prabhat (en-IN)', lang: 'en-IN' },
  { id: 'swara', label: 'Swara (hi-IN)', lang: 'hi-IN' },
  { id: 'madhur', label: 'Madhur (hi-IN)', lang: 'hi-IN' }
];

const TARGET_SAMPLE_RATE = 16000;
const SPEECH_START_RMS = 0.022;
const SPEECH_END_RMS = 0.015;
const SILENCE_SEND_MS = 900;
const MAX_RECORD_MS = 14000;

const INTERVIEW_STEPS = [
  { step: 0, label: 'Check-in' },
  { step: 1, label: 'Story' },
  { step: 2, label: 'Feelings' },
  { step: 3, label: 'Stakes' },
  { step: 4, label: 'Options' },
  { step: 5, label: 'Analysis' }
];

/**
 * Downsamples Float32 PCM samples to 16kHz mono 16-bit WAV bytes + base64 string.
 * Zero external libraries or ffmpeg required; works in Chrome, Edge, Brave, Firefox.
 */
function encodeWavBase64(chunks, inputSampleRate) {
  let totalLen = 0;
  for (let i = 0; i < chunks.length; i++) totalLen += chunks[i].length;
  if (totalLen === 0) return null;

  const merged = new Float32Array(totalLen);
  let offset = 0;
  for (let i = 0; i < chunks.length; i++) {
    merged.set(chunks[i], offset);
    offset += chunks[i].length;
  }

  // Downsample to 16kHz
  const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
  const outLength = Math.max(1, Math.round(merged.length / ratio));
  const pcm16 = new Int16Array(outLength);

  for (let i = 0; i < outLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(merged.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      sum += merged[j];
      count++;
    }
    const sample = count > 0 ? sum / count : merged[Math.min(start, merged.length - 1)];
    const clamped = Math.max(-1, Math.min(1, sample));
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }

  // Write 44-byte RIFF WAV header
  const buffer = new ArrayBuffer(44 + pcm16.length * 2);
  const view = new DataView(buffer);
  const writeStr = (pos, str) => {
    for (let i = 0; i < str.length; i++) view.setUint8(pos + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + pcm16.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true);  // AudioFormat = PCM
  view.setUint16(22, 1, true);  // Mono
  view.setUint32(24, TARGET_SAMPLE_RATE, true);
  view.setUint32(28, TARGET_SAMPLE_RATE * 2, true); // ByteRate
  view.setUint16(32, 2, true);  // BlockAlign
  view.setUint16(34, 16, true); // BitsPerSample
  writeStr(36, 'data');
  view.setUint32(40, pcm16.length * 2, true);

  let p = 44;
  for (let i = 0; i < pcm16.length; i++, p += 2) {
    view.setInt16(p, pcm16[i], true);
  }

  const bytes = new Uint8Array(buffer);
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

export default function VoiceLiveModal({
  isOpen,
  onClose,
  messages,
  onTurnComplete,
  getTheme,
  hasDecisionReady,
  onOpenDecisionModal
}) {
  // states: 'connecting' | 'listening' | 'transcribing' | 'thinking' | 'speaking' | 'muted' | 'error'
  const [voiceState, setVoiceState] = useState('connecting');
  const [wsConnected, setWsConnected] = useState(false);
  const [ttsMode, setTtsMode] = useState('neural');
  const [selectedVoice, setSelectedVoice] = useState('neerja');
  const [isMuted, setIsMuted] = useState(false);
  const [speechActive, setSpeechActive] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [lastReply, setLastReply] = useState('Connecting — I will greet you in a moment…');
  const [activeEmotion, setActiveEmotion] = useState({ detected_emotion: 'Calm_Focused', confidence_percentage: 95 });
  const [interviewPhase, setInterviewPhase] = useState('opening');
  const [interviewStep, setInterviewStep] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [latencyMs, setLatencyMs] = useState(null);

  const canvasRef = useRef(null);
  const wsRef = useRef(null);
  const audioCtxRef = useRef(null);
  const analyserRef = useRef(null);
  const micStreamRef = useRef(null);
  const processorNodeRef = useRef(null);
  const silentGainRef = useRef(null);
  const currentAudioRef = useRef(null);
  const animFrameRef = useRef(null);

  // Audio buffer + VAD refs
  const pcmChunksRef = useRef([]);
  const speechStartedAtRef = useRef(0);
  const lastVoiceAtRef = useRef(0);
  const speechFrameCountRef = useRef(0);
  const sampleRateRef = useRef(48000);
  const lastTranscriptRef = useRef('');

  const isOpenRef = useRef(false);
  const isMutedRef = useRef(false);
  const voiceStateRef = useRef('connecting');
  const messagesRef = useRef(messages);
  const sessionIdRef = useRef(null);
  const selectedVoiceRef = useRef('neerja');
  const emotionColorRef = useRef('#8B5CF6');
  const emotionNameRef = useRef('Calm_Focused');
  const simulatedEnergyRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const tapRipplesRef = useRef([]);
  const speechActiveRef = useRef(false);

  useEffect(() => { messagesRef.current = messages; }, [messages]);
  useEffect(() => { isMutedRef.current = isMuted; }, [isMuted]);
  useEffect(() => { voiceStateRef.current = voiceState; }, [voiceState]);
  useEffect(() => { selectedVoiceRef.current = selectedVoice; }, [selectedVoice]);
  useEffect(() => { speechActiveRef.current = speechActive; }, [speechActive]);

  const theme = getTheme(activeEmotion?.detected_emotion || 'Calm_Focused');
  useEffect(() => {
    emotionColorRef.current = theme?.color || '#8B5CF6';
    emotionNameRef.current = activeEmotion?.detected_emotion || 'Calm_Focused';
  }, [theme, activeEmotion]);

  // Track pointer across the whole viewport so the living orb looks directly at you
  useEffect(() => {
    if (!isOpen) return;
    const onMove = (e) => {
      const point = e.touches ? e.touches[0] : e;
      if (!point) return;
      pointerRef.current.tx = Math.max(-1, Math.min(1, (point.clientX / window.innerWidth - 0.5) * 2));
      pointerRef.current.ty = Math.max(-1, Math.min(1, (point.clientY / window.innerHeight - 0.5) * 2));
    };
    const onLeave = () => {
      pointerRef.current.tx = 0;
      pointerRef.current.ty = 0;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('touchmove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, [isOpen]);

  const resetCaptureBuffer = useCallback(() => {
    pcmChunksRef.current = [];
    speechStartedAtRef.current = 0;
    lastVoiceAtRef.current = 0;
    speechFrameCountRef.current = 0;
    setSpeechActive(false);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (currentAudioRef.current) {
      try {
        currentAudioRef.current.pause();
        currentAudioRef.current.src = '';
      } catch { }
      currentAudioRef.current = null;
    }
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch { }
    }
    simulatedEnergyRef.current = 0;
  }, []);

  const resumeListening = useCallback(() => {
    if (!isOpenRef.current) return;
    resetCaptureBuffer();
    if (isMutedRef.current) {
      setVoiceState('muted');
      voiceStateRef.current = 'muted';
      return;
    }
    setVoiceState('listening');
    voiceStateRef.current = 'listening';
  }, [resetCaptureBuffer]);

  const speakBrowserFallback = useCallback((replyText, onDone) => {
    if (!window.speechSynthesis) {
      setTimeout(onDone, 1000);
      return;
    }
    const clean = (replyText || '').replace(/[*_#`]/g, '');
    const utter = new SpeechSynthesisUtterance(clean);
    const vObj = VOICE_OPTIONS.find((v) => v.id === selectedVoiceRef.current);
    utter.lang = vObj?.lang || 'en-IN';
    utter.rate = 1.02;
    utter.pitch = 1.04;
    simulatedEnergyRef.current = 0.6;
    utter.onend = onDone;
    utter.onerror = onDone;
    window.speechSynthesis.speak(utter);
  }, []);

  const speakReply = useCallback((replyText, audioBase64, audioMime = 'audio/mpeg') => {
    stopSpeaking();
    setVoiceState('speaking');
    voiceStateRef.current = 'speaking';

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      simulatedEnergyRef.current = 0;
      if (!isOpenRef.current) return;
      setTimeout(() => resumeListening(), 320);
    };

    if (audioBase64) {
      try {
        if (window.speechSynthesis) {
          try { window.speechSynthesis.cancel(); } catch { }
        }
        const audio = new Audio(`data:${audioMime};base64,${audioBase64}`);
        currentAudioRef.current = audio;
        let usedFallback = false;

        if (audioCtxRef.current && analyserRef.current) {
          try {
            if (audioCtxRef.current.state === 'suspended') {
              audioCtxRef.current.resume().catch(() => { });
            }
            const srcNode = audioCtxRef.current.createMediaElementSource(audio);
            srcNode.connect(analyserRef.current);
            analyserRef.current.connect(audioCtxRef.current.destination);
          } catch {
            simulatedEnergyRef.current = 0.65;
          }
        } else {
          simulatedEnergyRef.current = 0.65;
        }

        const triggerFallback = () => {
          if (settled || usedFallback) return;
          usedFallback = true;
          try { audio.pause(); audio.src = ''; } catch { }
          speakBrowserFallback(replyText, finish);
        };

        audio.onended = finish;
        audio.onerror = triggerFallback;
        audio.play().catch(triggerFallback);
        return;
      } catch { }
    }

    speakBrowserFallback(replyText, finish);
  }, [stopSpeaking, resumeListening, speakBrowserFallback]);

  // Encodes recorded WAV chunk and ships straight over WebSocket (/ws/voice)
  const flushAudioTurn = useCallback(() => {
    if (voiceStateRef.current !== 'listening') return;
    const chunks = pcmChunksRef.current;
    if (!chunks || chunks.length < 4) {
      resetCaptureBuffer();
      return;
    }

    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      setErrorMsg('Voice WebSocket disconnected. Reconnecting…');
      resetCaptureBuffer();
      return;
    }

    const wavBase64 = encodeWavBase64(chunks, sampleRateRef.current);
    resetCaptureBuffer();

    if (!wavBase64) return;

    const vObj = VOICE_OPTIONS.find((v) => v.id === selectedVoiceRef.current);
    setVoiceState('transcribing');
    voiceStateRef.current = 'transcribing';
    setErrorMsg('');

    ws.send(JSON.stringify({
      type: 'audio_turn',
      audio_base64: wavBase64,
      language: vObj?.lang || 'en-IN',
      messages: (messagesRef.current || []).map((m) => ({ role: m.role, content: m.content })),
      session_id: sessionIdRef.current,
      voice: selectedVoiceRef.current,
      enable_tts: true
    }));
  }, [resetCaptureBuffer]);

  // Initialize Mic PCM Capture + WebSocket when modal opens
  useEffect(() => {
    if (!isOpen) return;
    isOpenRef.current = true;
    setVoiceState('connecting');
    voiceStateRef.current = 'connecting';
    setErrorMsg('');
    setLiveTranscript('');
    resetCaptureBuffer();

    const setupMicAndVad = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          }
        });
        if (!isOpenRef.current) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        micStreamRef.current = stream;

        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        const audioCtx = new AudioCtx();
        audioCtxRef.current = audioCtx;
        sampleRateRef.current = audioCtx.sampleRate;

        const analyser = audioCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.82;
        analyserRef.current = analyser;

        const source = audioCtx.createMediaStreamSource(stream);
        source.connect(analyser);

        // Capture PCM chunks via ScriptProcessor (2048 = 2x snappier VAD reaction!)
        const processor = audioCtx.createScriptProcessor(2048, 1, 1);
        const silentGain = audioCtx.createGain();
        silentGain.gain.value = 0; // Mute mic loopback so no echo!

        processor.onaudioprocess = (event) => {
          if (!isOpenRef.current || isMutedRef.current || voiceStateRef.current !== 'listening') {
            return;
          }
          const input = event.inputBuffer.getChannelData(0);
          let sq = 0;
          for (let i = 0; i < input.length; i++) sq += input[i] * input[i];
          const rms = Math.sqrt(sq / input.length);
          const now = Date.now();

          if (speechStartedAtRef.current === 0) {
            if (rms >= SPEECH_START_RMS) {
              speechFrameCountRef.current += 1;
              // Keep short lead-in buffer so first syllable isn't clipped
              pcmChunksRef.current.push(new Float32Array(input));
              if (pcmChunksRef.current.length > 3) pcmChunksRef.current.shift();
              if (speechFrameCountRef.current >= 2) {
                speechStartedAtRef.current = now;
                lastVoiceAtRef.current = now;
                setSpeechActive(true);
              }
            } else {
              speechFrameCountRef.current = 0;
              // Rolling 2-frame pre-buffer
              pcmChunksRef.current.push(new Float32Array(input));
              if (pcmChunksRef.current.length > 2) pcmChunksRef.current.shift();
            }
            return;
          }

          // Actively recording spoken utterance
          pcmChunksRef.current.push(new Float32Array(input));
          if (rms >= SPEECH_END_RMS) {
            lastVoiceAtRef.current = now;
          }

          const silentFor = now - lastVoiceAtRef.current;
          const totalDur = now - speechStartedAtRef.current;

          if (silentFor >= SILENCE_SEND_MS || totalDur >= MAX_RECORD_MS) {
            flushAudioTurn();
          }
        };

        source.connect(processor);
        processor.connect(silentGain);
        silentGain.connect(audioCtx.destination);
        processorNodeRef.current = processor;
        silentGainRef.current = silentGain;

        if (!isMutedRef.current && wsRef.current?.readyState === WebSocket.OPEN) {
          resumeListening();
        }
      } catch {
        setErrorMsg('Microphone permission denied or no mic detected. Please allow mic access in your browser.');
        setVoiceState('error');
        voiceStateRef.current = 'error';
      }
    };

    const connectWebSocket = () => {
      const ws = new WebSocket(wsUrl('/ws/voice'));
      wsRef.current = ws;

      ws.onmessage = (evt) => {
        if (!isOpenRef.current) return;
        try {
          const data = JSON.parse(evt.data);
          if (data.type === 'ready') {
            setWsConnected(true);
            const eng = data.status?.tts_engine || '';
            setTtsMode(eng.includes('edge-tts') ? 'neural' : 'browser');
          } else if (data.type === 'greeting') {
            // Human-like opening question spoken immediately on call start!
            setInterviewPhase(data.interview_phase || 'opening');
            setInterviewStep(data.interview_step ?? 0);
            setLastReply(data.message || 'Hey! Sab theek hai — kuch hua hai kya?');
            if (data.tts_engine) setTtsMode(data.tts_engine.startsWith('edge-tts') ? 'neural' : 'browser');
            speakReply(data.message || '', data.audio_base64, data.audio_mime);
          } else if (data.type === 'state') {
            if (data.state === 'transcribing') {
              setVoiceState('transcribing');
              voiceStateRef.current = 'transcribing';
            } else if (data.state === 'thinking') {
              setVoiceState('thinking');
              voiceStateRef.current = 'thinking';
            }
          } else if (data.type === 'transcript') {
            lastTranscriptRef.current = data.text || '';
            setLiveTranscript(data.text || '');
          } else if (data.type === 'reply_text') {
            if (data.emotion_analysis) setActiveEmotion(data.emotion_analysis);
            if (data.interview_phase) setInterviewPhase(data.interview_phase);
            if (typeof data.interview_step === 'number') setInterviewStep(data.interview_step);
            if (data.message) setLastReply(data.message);
          } else if (data.type === 'no_speech') {
            setLastReply("Didn't catch clear words — try speaking a little closer to your mic.");
            resumeListening();
          } else if (data.type === 'response') {
            if (data.session_id) sessionIdRef.current = data.session_id;
            if (data.emotion_analysis) setActiveEmotion(data.emotion_analysis);
            if (data.interview_phase) setInterviewPhase(data.interview_phase);
            if (typeof data.interview_step === 'number') setInterviewStep(data.interview_step);
            if (typeof data.latency_ms === 'number') setLatencyMs(data.latency_ms);
            setLastReply(data.message || '');
            if (data.tts_engine) setTtsMode(data.tts_engine.startsWith('edge-tts') ? 'neural' : 'browser');
            onTurnComplete?.(lastTranscriptRef.current, data);
            lastTranscriptRef.current = '';
            speakReply(data.message || '', data.audio_base64, data.audio_mime);
          } else if (data.type === 'error') {
            setErrorMsg(data.detail || 'Voice stream error.');
            resumeListening();
          }
        } catch { }
      };

      ws.onclose = () => {
        setWsConnected(false);
      };

      ws.onerror = () => {
        setWsConnected(false);
        setErrorMsg('Cannot reach voice backend (/ws/voice). Ensure backend is running on port 8000.');
      };
    };

    setupMicAndVad();
    connectWebSocket();

    return () => {
      isOpenRef.current = false;
      stopSpeaking();
      resetCaptureBuffer();
      if (processorNodeRef.current) {
        try { processorNodeRef.current.disconnect(); } catch { }
        processorNodeRef.current = null;
      }
      if (silentGainRef.current) {
        try { silentGainRef.current.disconnect(); } catch { }
        silentGainRef.current = null;
      }
      if (wsRef.current) {
        try { wsRef.current.close(); } catch { }
        wsRef.current = null;
      }
      if (micStreamRef.current) {
        micStreamRef.current.getTracks().forEach((t) => t.stop());
        micStreamRef.current = null;
      }
      if (audioCtxRef.current) {
        try { audioCtxRef.current.close(); } catch { }
        audioCtxRef.current = null;
      }
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen]);

  // 60fps Lifelike Expressive Presence Orb (gaze tracking, blinking, lip-sync wave, spectrum halo, particles)
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const freqData = new Uint8Array(64);
    let smoothLevel = 0;
    let smoothLow = 0;
    let smoothMid = 0;
    let smoothHigh = 0;

    // Natural organic blinking scheduler (with occasional double-blink)
    let blinkAmount = 0; // 0 = open, 1 = closed
    let blinkState = 'idle';
    let blinkTimer = 0;
    let nextBlinkAt = performance.now() + 2400 + Math.random() * 2000;
    let pendingDoubleBlink = false;

    // Ambient floating constellation particles
    const particles = Array.from({ length: 28 }, (_, i) => ({
      angle: (i / 28) * Math.PI * 2,
      radiusOffset: 24 + (i % 5) * 14,
      speed: (0.18 + (i % 7) * 0.05) * (i % 2 === 0 ? 1 : -1),
      size: 1.4 + (i % 3) * 0.9,
      phase: i * 1.13
    }));

    const hexToRgba = (hex, alpha) => {
      const clean = (hex || '#8B5CF6').replace('#', '');
      const num = parseInt(clean, 16);
      const r = (num >> 16) & 255;
      const g = (num >> 8) & 255;
      const b = num & 255;
      return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    };

    const drawRoundedPill = (x, y, wRect, hRect, rad) => {
      const r = Math.min(rad, wRect / 2, hRect / 2);
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + wRect - r, y);
      ctx.quadraticCurveTo(x + wRect, y, x + wRect, y + r);
      ctx.lineTo(x + wRect, y + hRect - r);
      ctx.quadraticCurveTo(x + wRect, y + hRect, x + wRect - r, y + hRect);
      ctx.lineTo(x + r, y + hRect);
      ctx.quadraticCurveTo(x, y + hRect, x, y + hRect - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const draw = (timeMs) => {
      if (!isOpenRef.current) return;
      const t = timeMs * 0.001;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const state = voiceStateRef.current;
      const emo = emotionNameRef.current || 'Calm_Focused';
      const colorHex = emotionColorRef.current || '#8B5CF6';

      ctx.clearRect(0, 0, w, h);

      // Smooth pointer gaze interpolation
      pointerRef.current.x += (pointerRef.current.tx - pointerRef.current.x) * 0.1;
      pointerRef.current.y += (pointerRef.current.ty - pointerRef.current.y) * 0.1;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      // Read live audio FFT split into low / mid / high vocal bands
      let rawEnergy = 0, rawLow = 0, rawMid = 0, rawHigh = 0;
      if (analyserRef.current && state !== 'muted') {
        analyserRef.current.getByteFrequencyData(freqData);
        for (let i = 0; i < 8; i++) rawLow += freqData[i];
        for (let i = 8; i < 24; i++) rawMid += freqData[i];
        for (let i = 24; i < 42; i++) rawHigh += freqData[i];
        rawLow /= 8 * 255;
        rawMid /= 16 * 255;
        rawHigh /= 18 * 255;
        rawEnergy = rawLow * 0.45 + rawMid * 0.4 + rawHigh * 0.15;
      }

      if (state === 'speaking') {
        const vocalSim =
          0.24 +
          Math.abs(Math.sin(t * 8.2)) * 0.25 +
          Math.abs(Math.sin(t * 14.5)) * 0.14;
        if (simulatedEnergyRef.current > 0 || rawEnergy < 0.04) {
          rawEnergy = Math.max(rawEnergy, vocalSim);
          rawLow = Math.max(rawLow, vocalSim * 0.9);
          rawMid = Math.max(rawMid, vocalSim * 1.1);
          rawHigh = Math.max(rawHigh, vocalSim * 0.65);
        }
      } else if (state === 'thinking' || state === 'transcribing') {
        rawEnergy = 0.15 + Math.sin(t * 4.2) * 0.05;
      } else if (state === 'listening') {
        rawEnergy = Math.max(rawEnergy, 0.045 + Math.sin(t * 2.1) * 0.02);
      } else {
        rawEnergy = 0.015;
      }

      smoothLevel += (rawEnergy - smoothLevel) * 0.2;
      smoothLow += (rawLow - smoothLow) * 0.22;
      smoothMid += (rawMid - smoothMid) * 0.24;
      smoothHigh += (rawHigh - smoothHigh) * 0.22;

      // Subtle living head/orb float + empathetic lean toward user when listening
      const nodY =
        state === 'speaking'
          ? Math.sin(t * 5.2) * (3 + smoothLow * 5)
          : state === 'listening' && speechActiveRef.current
            ? Math.sin(t * 3.8) * 3.5
            : Math.sin(t * 1.6) * 4;
      const orbX = cx + px * 11;
      const orbY = cy + py * 9 + nodY;
      const baseRadius = 104 + smoothLevel * 28 + (state === 'listening' && speechActiveRef.current ? 6 : 0);

      // Update organic blink animation
      if (state === 'muted') {
        blinkAmount += (0.85 - blinkAmount) * 0.15;
      } else if (blinkState === 'idle' && timeMs >= nextBlinkAt) {
        blinkState = 'closing';
        blinkTimer = timeMs;
      } else if (blinkState === 'closing') {
        const p = (timeMs - blinkTimer) / 90;
        blinkAmount = Math.min(1, p);
        if (p >= 1) {
          blinkState = 'opening';
          blinkTimer = timeMs;
        }
      } else if (blinkState === 'opening') {
        const p = (timeMs - blinkTimer) / 130;
        blinkAmount = Math.max(0, 1 - p);
        if (p >= 1) {
          blinkState = 'idle';
          if (pendingDoubleBlink) {
            pendingDoubleBlink = false;
            nextBlinkAt = timeMs + 140;
          } else {
            pendingDoubleBlink = Math.random() < 0.22;
            nextBlinkAt = timeMs + 2600 + Math.random() * 2800;
          }
        }
      } else {
        blinkAmount += (0 - blinkAmount) * 0.2;
      }

      // 1. Deep Atmospheric Emotion Bloom
      const bloom = ctx.createRadialGradient(orbX, orbY, baseRadius * 0.2, orbX, orbY, baseRadius * 2.15);
      bloom.addColorStop(0, hexToRgba(colorHex, 0.44 + smoothLevel * 0.28));
      bloom.addColorStop(0.45, 'rgba(56, 189, 248, 0.16)');
      bloom.addColorStop(1, 'rgba(3, 4, 7, 0)');
      ctx.fillStyle = bloom;
      ctx.beginPath();
      ctx.arc(orbX, orbY, baseRadius * 2.15, 0, Math.PI * 2);
      ctx.fill();

      // 2. Tap Ripple Feedback Rings
      tapRipplesRef.current = tapRipplesRef.current.filter((rp) => (timeMs - rp.start) < 850);
      for (const rp of tapRipplesRef.current) {
        const prog = (timeMs - rp.start) / 850;
        ctx.strokeStyle = hexToRgba('#ffffff', (1 - prog) * 0.55);
        ctx.lineWidth = 2.5 * (1 - prog);
        ctx.beginPath();
        ctx.arc(orbX, orbY, baseRadius + prog * 110, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 3. Expanding Soft Audio Waves
      for (let r = 0; r < 3; r++) {
        const phase = (t * (state === 'thinking' || state === 'transcribing' ? 1.35 : state === 'speaking' ? 1.05 : 0.65) + r * 0.33) % 1;
        const ringRadius = baseRadius + 20 + phase * (58 + smoothLevel * 58);
        const alpha = (1 - phase) * (0.2 + smoothLevel * 0.4);
        ctx.strokeStyle = r % 2 === 0 ? hexToRgba(colorHex, alpha) : `rgba(56, 189, 248, ${alpha * 0.9})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(orbX, orbY, ringRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // 4. Radial Circular Audio Spectrum Halo (64 soft rounded bars synced to voice!)
      const barCount = 64;
      const barBaseR = baseRadius + 24;
      ctx.save();
      ctx.translate(orbX, orbY);
      for (let i = 0; i < barCount; i++) {
        const a = (i / barCount) * Math.PI * 2 - Math.PI / 2;
        const fIdx = Math.floor((i % 32) * 1.3);
        const audioBar = state === 'muted' ? 0 : (freqData[fIdx] / 255) * 26;
        const idleBreath =
          state === 'thinking' || state === 'transcribing'
            ? (Math.sin(t * 5 + i * 0.45) * 0.5 + 0.5) * 11
            : state === 'speaking'
              ? Math.abs(Math.sin(t * 9 + i * 0.55)) * (8 + smoothMid * 22)
              : (Math.sin(t * 2.2 + i * 0.35) * 0.5 + 0.5) * 4;
        const len = 3 + Math.max(audioBar, idleBreath);
        const x1 = Math.cos(a) * barBaseR;
        const y1 = Math.sin(a) * barBaseR;
        const x2 = Math.cos(a) * (barBaseR + len);
        const y2 = Math.sin(a) * (barBaseR + len);
        ctx.strokeStyle = i % 2 === 0
          ? hexToRgba(colorHex, 0.35 + Math.min(0.6, len / 28))
          : `rgba(125, 211, 252, ${0.28 + Math.min(0.55, len / 30)})`;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
      }
      ctx.restore();

      // 5. Floating Constellation Micro-Particles
      for (const p of particles) {
        const orbitR =
          baseRadius +
          (state === 'listening' && speechActiveRef.current ? p.radiusOffset * 0.65 : p.radiusOffset) +
          smoothLevel * 32 +
          Math.sin(t * 2 + p.phase) * 6;
        const a = p.angle + t * p.speed * (state === 'thinking' || state === 'transcribing' ? 2.8 : 1);
        const sx = orbX + Math.cos(a) * orbitR;
        const sy = orbY + Math.sin(a) * orbitR;
        const pAlpha = 0.28 + (Math.sin(t * 3 + p.phase) * 0.5 + 0.5) * 0.52;
        ctx.fillStyle = p.phase % 2 > 1 ? hexToRgba('#ffffff', pAlpha) : hexToRgba(colorHex, pAlpha + 0.15);
        ctx.beginPath();
        ctx.arc(sx, sy, p.size + smoothHigh * 1.4, 0, Math.PI * 2);
        ctx.fill();
      }

      // 6. Outer Organic Liquid Membrane
      const points = 96;
      const speedMult =
        state === 'thinking' || state === 'transcribing'
          ? 4.4
          : state === 'speaking'
            ? 5.6
            : 2.1;
      const wobbleAmp = 4.5 + smoothLevel * (state === 'speaking' ? 22 : 16);

      const orbGrad = ctx.createLinearGradient(
        orbX - baseRadius * Math.cos(t * 0.6),
        orbY - baseRadius * Math.sin(t * 0.6),
        orbX + baseRadius * Math.cos(t * 0.6),
        orbY + baseRadius * Math.sin(t * 0.6)
      );
      orbGrad.addColorStop(0, '#E0F2FE');
      orbGrad.addColorStop(0.24, '#38BDF8');
      orbGrad.addColorStop(0.62, colorHex);
      orbGrad.addColorStop(1, '#312E81');

      ctx.save();
      ctx.beginPath();
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * Math.PI * 2;
        const binBoost = state === 'muted' ? 0 : (freqData[i % 24] / 255) * 12;
        const harmonic =
          Math.sin(angle * 3 + t * speedMult) * wobbleAmp * 0.5 +
          Math.cos(angle * 5 - t * (speedMult * 0.85)) * wobbleAmp * 0.3 +
          Math.sin(angle * 2 + t * 1.5) * wobbleAmp * 0.25;
        const radius = baseRadius + harmonic + binBoost;
        const x = orbX + Math.cos(angle) * radius;
        const y = orbY + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = orbGrad;
      ctx.shadowBlur = 42 + smoothLevel * 40;
      ctx.shadowColor = colorHex;
      ctx.fill();

      // Inner dark velvet faceplate for expressive eyes & voice ribbon (clean depth!)
      ctx.shadowBlur = 0;
      const faceRadius = baseRadius * 0.72;
      const faceX = orbX + px * 9;
      const faceY = orbY + py * 7;
      const faceGrad = ctx.createRadialGradient(
        faceX - faceRadius * 0.25,
        faceY - faceRadius * 0.3,
        6,
        faceX,
        faceY,
        faceRadius
      );
      faceGrad.addColorStop(0, 'rgba(20, 26, 48, 0.78)');
      faceGrad.addColorStop(0.65, 'rgba(8, 11, 24, 0.90)');
      faceGrad.addColorStop(1, 'rgba(4, 6, 15, 0.96)');
      ctx.fillStyle = faceGrad;
      ctx.beginPath();
      ctx.arc(faceX, faceY, faceRadius, 0, Math.PI * 2);
      ctx.fill();

      // Subtle glossy rim reflection on top-left
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(faceX, faceY, faceRadius - 1, Math.PI * 1.12, Math.PI * 1.72);
      ctx.stroke();

      // 7. Expressive Human-Like Eyes (gaze tracking + blinking + emotion shapes!)
      const isHappy = /Joy|Hopeful|Relieved|Curious/i.test(emo);
      const isSoft = /Fatigued|Sad|Lonely/i.test(emo);
      const isAlert = /Stress|Anxious|Overwhelmed/i.test(emo);

      let eyeOffsetX = px * 11;
      let eyeOffsetY = py * 9;
      if (state === 'thinking' || state === 'transcribing') {
        eyeOffsetX += Math.sin(t * 2.1) * 10;
        eyeOffsetY -= 7 + Math.cos(t * 1.7) * 3;
      }

      const eyeSpacing = faceRadius * 0.42;
      const eyeBaseY = faceY - faceRadius * 0.1 + eyeOffsetY * 0.65;
      const eyeCenterLX = faceX - eyeSpacing + eyeOffsetX * 0.65;
      const eyeCenterRX = faceX + eyeSpacing + eyeOffsetX * 0.65;
      const eyeW = isAlert ? 22 : 20;
      const baseEyeH = isAlert ? 28 : isSoft ? 17 : 23;
      const eyeH = Math.max(3, baseEyeH * (1 - blinkAmount * 0.88));
      const eyeGlowColor =
        state === 'listening' && speechActiveRef.current
          ? '#67E8F9'
          : state === 'speaking'
            ? '#FFFFFF'
            : isHappy
              ? '#A7F3D0'
              : '#E0F2FE';

      ctx.save();
      ctx.shadowBlur = state === 'listening' && speechActiveRef.current ? 22 : 16;
      ctx.shadowColor = eyeGlowColor;
      ctx.fillStyle = eyeGlowColor;
      ctx.strokeStyle = eyeGlowColor;
      ctx.lineCap = 'round';

      if (isHappy && blinkAmount < 0.35 && state !== 'muted' && state !== 'thinking') {
        // Warm smiling crescent eyes (^ ^)
        ctx.lineWidth = 5;
        for (const ex of [eyeCenterLX, eyeCenterRX]) {
          ctx.beginPath();
          ctx.arc(ex, eyeBaseY + 6, 11, Math.PI * 1.15, Math.PI * 1.85);
          ctx.stroke();
        }
      } else if (state === 'muted' || blinkAmount > 0.72) {
        // Peaceful closed/blinking line eyes
        ctx.lineWidth = 3.8;
        for (const ex of [eyeCenterLX, eyeCenterRX]) {
          ctx.beginPath();
          ctx.moveTo(ex - 9, eyeBaseY + 2);
          ctx.quadraticCurveTo(ex, eyeBaseY + 6, ex + 9, eyeBaseY + 2);
          ctx.stroke();
        }
      } else {
        // Soft luminous rounded eyes with subtle specular catchlights (looks alive!)
        const talkSquint = state === 'speaking' ? smoothMid * 3.5 : 0;
        const drawEye = (ex) => {
          const hCur = Math.max(4, eyeH - talkSquint);
          drawRoundedPill(ex - eyeW / 2, eyeBaseY - hCur / 2, eyeW, hCur, eyeW / 2);
          ctx.fill();
          // Tiny pupil catchlight shimmer
          if (hCur > 10) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
            ctx.beginPath();
            ctx.arc(ex + px * 2.5 - 3, eyeBaseY - hCur * 0.22 + py * 1.8, 3.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = eyeGlowColor;
          }
        };
        drawEye(eyeCenterLX);
        drawEye(eyeCenterRX);
      }
      ctx.restore();

      // 8. Expressive Voice-Synced Mouth / Speech Ribbon
      const mouthY = faceY + faceRadius * 0.34 + eyeOffsetY * 0.28;
      const mouthX = faceX + eyeOffsetX * 0.32;
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = state === 'speaking' ? '#38BDF8' : colorHex;

      if (state === 'thinking' || state === 'transcribing') {
        // Animated thoughtful triple pulse dots
        for (let d = -1; d <= 1; d++) {
          const bounce = Math.sin(t * 6.5 - d * 1.1) * 4;
          const rDot = 3.2 + (Math.sin(t * 6.5 - d * 1.1) * 0.5 + 0.5) * 1.5;
          ctx.fillStyle = d === 0 ? '#E0F2FE' : hexToRgba(colorHex, 0.95);
          ctx.beginPath();
          ctx.arc(mouthX + d * 14, mouthY + bounce, rDot, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (state === 'speaking') {
        // Real audio-synced flowing vocal speech ribbon (feels like a human talking!)
        const ribW = 54 + smoothLow * 16;
        const ribAmp = 5 + smoothMid * 19 + smoothLow * 9;
        const ribbonGrad = ctx.createLinearGradient(mouthX - ribW / 2, mouthY, mouthX + ribW / 2, mouthY);
        ribbonGrad.addColorStop(0, hexToRgba(colorHex, 0.85));
        ribbonGrad.addColorStop(0.5, '#FFFFFF');
        ribbonGrad.addColorStop(1, '#38BDF8');

        ctx.fillStyle = ribbonGrad;
        ctx.beginPath();
        const segs = 28;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const env = Math.sin(u * Math.PI); // Taper neatly at corners of mouth
          const mx = mouthX - ribW / 2 + u * ribW;
          const my = mouthY - env * (ribAmp * 0.55 + Math.sin(u * 10 + t * 14) * ribAmp * 0.28);
          if (i === 0) ctx.moveTo(mx, my);
          else ctx.lineTo(mx, my);
        }
        for (let i = segs; i >= 0; i--) {
          const u = i / segs;
          const env = Math.sin(u * Math.PI);
          const mx = mouthX - ribW / 2 + u * ribW;
          const my = mouthY + env * (ribAmp * 0.72 + Math.cos(u * 8 - t * 12) * ribAmp * 0.25);
          ctx.lineTo(mx, my);
        }
        ctx.closePath();
        ctx.fill();
      } else if (state === 'listening' && speechActiveRef.current) {
        // Attentive slight "oh!" / live mirrored mic wave while hearing you
        const openR = 5 + smoothLevel * 18;
        ctx.strokeStyle = '#67E8F9';
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mouthX - 20, mouthY);
        ctx.quadraticCurveTo(mouthX, mouthY + openR, mouthX + 20, mouthY);
        ctx.stroke();
      } else {
        // Warm subtle human smile curve
        const smileDrop = isSoft ? -2 : isHappy ? 13 : 8;
        ctx.strokeStyle = hexToRgba('#E0F2FE', state === 'muted' ? 0.35 : 0.85);
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(mouthX - 18, mouthY - 1);
        ctx.quadraticCurveTo(mouthX, mouthY + smileDrop, mouthX + 18, mouthY - 1);
        ctx.stroke();
      }
      ctx.restore();

      ctx.restore();
      animFrameRef.current = requestAnimationFrame(draw);
    };

    animFrameRef.current = requestAnimationFrame(draw);
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isOpen]);

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    isMutedRef.current = next;
    resetCaptureBuffer();
    if (next) {
      stopSpeaking();
      setVoiceState('muted');
      voiceStateRef.current = 'muted';
    } else {
      resumeListening();
    }
  };

  const handleInterrupt = () => {
    stopSpeaking();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'interrupt' }));
    }
    setLiveTranscript('');
    resumeListening();
  };

  const handleVoiceChange = (voiceId) => {
    setSelectedVoice(voiceId);
    selectedVoiceRef.current = voiceId;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'set_voice', voice: voiceId }));
    }
  };

  const handleRestartInterview = () => {
    stopSpeaking();
    resetCaptureBuffer();
    setLiveTranscript('');
    setInterviewPhase('opening');
    setInterviewStep(0);
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'restart_interview' }));
    } else {
      resumeListening();
    }
  };

  const handleSkipToDecision = () => {
    stopSpeaking();
    resetCaptureBuffer();
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'skip_to_decision',
        messages: (messagesRef.current || []).map((m) => ({ role: m.role, content: m.content })),
        session_id: sessionIdRef.current,
        voice: selectedVoiceRef.current,
        enable_tts: true
      }));
    }
  };

  if (!isOpen) return null;

  const stateLabel = {
    connecting: 'Connecting Voice WebSocket…',
    listening: speechActive ? 'Hearing you… pause briefly to send' : 'Listening… Speak naturally',
    transcribing: 'Transcribing your voice (backend STT)…',
    thinking: 'NeuroBot is thinking…',
    speaking: 'Speaking… Tap orb to interrupt',
    muted: 'Microphone Muted',
    error: 'Voice Error'
  }[voiceState] || 'Live Voice';

  const isLiveActive = voiceState === 'speaking' || voiceState === 'thinking' || speechActive;

  return (
    <div className="fixed inset-0 z-[100] flex flex-col items-center justify-between bg-[#131314]/[0.97] backdrop-blur-3xl p-5 sm:p-8 animate-message select-none overflow-y-auto">
      {/* Soft ambient volumetric glow matching Gemini Live + current emotion */}
      <div
        className="pointer-events-none fixed inset-0 transition-all duration-1000 opacity-30"
        style={{
          background: `radial-gradient(circle at 50% 42%, ${theme?.color || '#4285F4'}42 0%, rgba(155,114,203,0.16) 28%, rgba(19,19,20,0) 62%)`
        }}
      />

      {/* TOP BAR (Clean Gemini Live Style) */}
      <div className="relative z-10 w-full max-w-4xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E1F20] border border-white/[0.08] text-[12px] text-[#E3E3E3]">
            <Radio className={`w-3.5 h-3.5 ${wsConnected ? 'text-[#6DD58C] animate-pulse' : 'text-[#FDD663]'}`} />
            <span className="font-medium">{wsConnected ? 'Live Voice' : 'Connecting'}</span>
            <span className="text-[#5F6368]">·</span>
            <Volume2 className="w-3.5 h-3.5 text-[#A8C7FA]" />
            <span className="text-[#C4C7C5] text-[11.5px]">{ttsMode === 'neural' ? 'Neural Audio' : 'Browser Voice'}</span>
          </div>

          {activeEmotion?.detected_emotion && (
            <span
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-medium"
              style={{
                backgroundColor: `${theme?.color || '#A8C7FA'}1E`,
                color: theme?.color || '#A8C7FA'
              }}
            >
              <Sparkles className="w-3 h-3" />
              <span>{theme?.label || activeEmotion.detected_emotion}</span>
            </span>
          )}

          {latencyMs !== null && (
            <span className="px-2.5 py-1 rounded-full bg-[#1E1F20] text-[11px] font-mono-num text-[#8E918F]">
              {(latencyMs / 1000).toFixed(1)}s
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {hasDecisionReady && (
            <button
              onClick={() => {
                onClose();
                onOpenDecisionModal?.();
              }}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#004A77] hover:bg-[#005B94] text-[#C2E7FF] text-[12.5px] font-medium transition-colors"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Open Dossier</span>
            </button>
          )}
          <button
            onClick={onClose}
            className="w-10 h-10 rounded-full bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#E3E3E3] flex items-center justify-center transition-colors"
            title="Exit Live Voice"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* CENTER: AUDIO-REACTIVE ORB WITH COUNTER-ROTATING NEON RINGS */}
      <div className="relative z-10 flex flex-col items-center justify-center flex-1 w-full max-w-3xl gap-5 my-4">
        <div
          onClick={() => {
            tapRipplesRef.current.push({ start: performance.now() });
            if (voiceState === 'speaking') handleInterrupt();
            else if (speechActive) flushAudioTurn();
            else handleToggleMute();
          }}
          className={`orb-neon-ring-shell relative flex items-center justify-center cursor-pointer group ${
            isLiveActive ? 'orb-neon-active' : ''
          }`}
          title={
            voiceState === 'speaking'
              ? 'Tap to interrupt'
              : speechActive
                ? 'Tap to send speech now'
                : 'Tap to mute / unmute'
          }
        >
          {/* Soft rotating neon halo behind orb */}
          <div className="orb-neon-glow" aria-hidden="true" />
          {/* Inner clockwise neon comet ring */}
          <div className="orb-neon-cw" aria-hidden="true" />
          {/* Outer anti-clockwise neon comet ring */}
          <div className="orb-neon-ccw" aria-hidden="true" />

          <div className="relative z-10 rounded-full overflow-hidden bg-[#131314]/45 backdrop-blur-md">
            <canvas
              ref={canvasRef}
              width={460}
              height={460}
              className="w-[260px] h-[260px] sm:w-[340px] sm:h-[340px] transition-transform duration-300 group-hover:scale-[1.03] active:scale-[0.98]"
            />
          </div>
        </div>

        {/* Status Pill + Action Chips */}
        <div className="flex items-center gap-2 flex-wrap justify-center pt-1">
          <div className="px-4 py-1.5 rounded-full bg-[#1E1F20] border border-white/[0.08] text-[12.5px] font-medium text-[#E3E3E3] flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                voiceState === 'muted'
                  ? 'bg-[#FDD663]'
                  : isLiveActive
                  ? 'bg-[#A8C7FA] animate-ping'
                  : 'bg-[#6DD58C]'
              }`}
            />
            <span>{stateLabel}</span>
          </div>
          {voiceState === 'listening' && speechActive && (
            <button
              onClick={flushAudioTurn}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#A8C7FA] hover:bg-[#C2E7FF] text-[#062E6F] text-[12px] font-semibold shadow-lg transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Done Speaking</span>
            </button>
          )}
          {interviewStep >= 1 && interviewStep <= 4 && interviewPhase !== 'decision_delivered' && (
            <button
              onClick={handleSkipToDecision}
              className="px-3.5 py-1.5 rounded-full bg-[#1E1F20] hover:bg-[#282A2C] border border-[#A8C7FA]/35 text-[#A8C7FA] text-[11.5px] font-medium transition-colors"
            >
              Skip → Analyze Now
            </button>
          )}
          {(interviewPhase === 'decision_delivered' || interviewPhase === 'done') && (
            <button
              onClick={handleRestartInterview}
              className="px-3.5 py-1.5 rounded-full bg-[#1E1F20] hover:bg-[#282A2C] border border-[#6DD58C]/40 text-[#6DD58C] text-[11.5px] font-medium transition-colors"
            >
              New Check-In
            </button>
          )}
        </div>

        {/* Clean Gemini Stepper Pills */}
        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          {INTERVIEW_STEPS.map((s) => {
            const done = interviewStep > s.step || interviewPhase === 'decision_delivered';
            const active = interviewStep === s.step && interviewPhase !== 'decision_delivered';
            return (
              <div
                key={s.step}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors ${
                  active
                    ? 'bg-[#004A77] text-[#C2E7FF]'
                    : done
                    ? 'bg-[#6DD58C]/15 text-[#6DD58C]'
                    : 'bg-[#1E1F20] text-[#8E918F]'
                  }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-[#A8C7FA] animate-pulse' : done ? 'bg-[#6DD58C]' : 'bg-[#5F6368]'}`} />
                {s.label}
              </div>
            );
          })}
        </div>

        {/* LIVE CAPTION CARD WITH MOVING CLOCKWISE + ANTI-CLOCKWISE NEON BORDER */}
        <div className="w-full max-w-2xl px-2">
          <div className="neon-border-outer">
            <div className="neon-border-ambient" aria-hidden="true">
              <div className="neon-beam-cw" />
              <div className="neon-beam-ccw" />
            </div>
            <div className="neon-border-track">
              <div className="neon-beam-cw" aria-hidden="true" />
              <div className="neon-beam-ccw" aria-hidden="true" />
              <div className="gem-composer rounded-[28px] px-6 py-4 text-center space-y-2 min-h-[82px] flex flex-col items-center justify-center">
                {errorMsg ? (
                  <p className="text-sm text-[#F28B82] font-mono">{errorMsg}</p>
                ) : (
                  <>
                    {liveTranscript && (
                      <p className="text-[15px] sm:text-[16px] font-medium text-[#E3E3E3] leading-snug">
                        “{liveTranscript}”
                      </p>
                    )}
                    {lastReply && (
                      <p className="text-[13.5px] sm:text-[14.5px] text-[#C4C7C5] leading-relaxed">
                        {lastReply}
                      </p>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM DOCK (Voice Chips + Clean Controls Capsule) */}
      <div className="relative z-10 w-full max-w-2xl flex flex-col items-center gap-3.5">
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {VOICE_OPTIONS.map((v) => (
            <button
              key={v.id}
              onClick={() => handleVoiceChange(v.id)}
              className={`px-3.5 py-1.5 rounded-full text-[11.5px] font-medium transition-colors ${
                selectedVoice === v.id
                  ? 'bg-[#004A77] text-[#C2E7FF]'
                  : 'bg-[#1E1F20] text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3]'
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#1E1F20] border border-white/[0.08] shadow-[0_12px_40px_rgba(0,0,0,0.6)]">
          <button
            onClick={handleToggleMute}
            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
              isMuted
                ? 'bg-[#FDD663]/20 text-[#FDD663] ring-1 ring-[#FDD663]/50'
                : 'bg-[#282A2C] hover:bg-[#333537] text-[#E3E3E3]'
            }`}
            title={isMuted ? 'Unmute Mic' : 'Mute Mic'}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {voiceState === 'speaking' && (
            <button
              onClick={handleInterrupt}
              className="w-12 h-12 rounded-full flex items-center justify-center bg-[#004A77] hover:bg-[#005B94] text-[#C2E7FF] transition-all"
              title="Stop & Interrupt"
            >
              <Square className="w-4 h-4 fill-current" />
            </button>
          )}

          <button
            onClick={onClose}
            className="w-12 h-12 rounded-full flex items-center justify-center bg-[#F28B82] hover:bg-[#F6AEA9] text-[#131314] transition-all shadow-lg shadow-[#F28B82]/25"
            title="End Voice-to-Voice"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
