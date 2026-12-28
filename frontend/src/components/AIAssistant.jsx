import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Send,
  Mic,
  MicOff,
  Sparkles,
  User,
  Zap,
  RefreshCw,
  ArrowRight,
  AudioLines,
  Plus,
  PanelLeftClose,
  PanelLeftOpen,
  History,
  Copy,
  Check,
  ShieldCheck,
  Clock,
  CheckCircle2,
  Maximize2,
  Search,
  ChevronDown,
  ChevronUp,
  Activity,
  GraduationCap,
  Code2,
  Briefcase,
  Users,
  Command,
  Layers,
  Database,
  MessageSquare,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  Code,
  Eye,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal
} from 'lucide-react';
import RobotCharacter3D from './RobotCharacter3D';
import { apiUrl, API_BASE_URL } from '../config/api';
import { handleMorphTilt, resetMorphTilt, useScrollProgress } from '../hooks/useMotion';
import DecisionModal3D from './DecisionModal3D';
import VoiceLiveModal from './VoiceLiveModal';
import CommandPalette from './CommandPalette';
import ModelLabPanel from './ModelLabPanel';
import DatasetLabPanel from './DatasetLabPanel';
import SystemTelemetryPanel from './SystemTelemetryPanel';
import InteractiveGridBG from './InteractiveGridBG';

// Calm Material You / Gemini dark emotion accents
const EMOTION_THEMES = {
  Calm_Focused: { color: '#A8C7FA', label: 'Calm & Focused', glow: 'rgba(168, 199, 250, 0.28)' },
  High_Stress: { color: '#F28B82', label: 'High Stress', glow: 'rgba(242, 139, 130, 0.28)' },
  Fatigued_Burnout: { color: '#FDD663', label: 'Fatigued & Burnout', glow: 'rgba(253, 214, 99, 0.26)' },
  Frustrated_Angry: { color: '#FF8A65', label: 'Frustrated & Angry', glow: 'rgba(255, 138, 101, 0.26)' },
  Anxious_Uncertain: { color: '#D7AEFB', label: 'Anxious & Uncertain', glow: 'rgba(215, 174, 251, 0.26)' },
  Sad_Demotivated: { color: '#8AB4F8', label: 'Sad & Demotivated', glow: 'rgba(138, 180, 248, 0.26)' },
  Overwhelmed_Chaos: { color: '#F6AEA9', label: 'Overwhelmed', glow: 'rgba(246, 174, 169, 0.26)' },
  Hopeful_Confident: { color: '#81C995', label: 'Hopeful & Confident', glow: 'rgba(129, 201, 149, 0.26)' },
  Guilty_Regretful: { color: '#FCAD70', label: 'Guilty & Regretful', glow: 'rgba(252, 173, 112, 0.26)' },
  Bored_Unmotivated: { color: '#9AA0A6', label: 'Bored & Unmotivated', glow: 'rgba(154, 160, 166, 0.22)' },
  Lonely_Isolated: { color: '#B39DDB', label: 'Lonely & Isolated', glow: 'rgba(179, 157, 219, 0.26)' },
  Jealous_Insecure: { color: '#FDE293', label: 'Insecure', glow: 'rgba(253, 226, 147, 0.24)' },
  Relieved_Grateful: { color: '#6DD58C', label: 'Relieved & Grateful', glow: 'rgba(109, 213, 140, 0.26)' },
  Curious_Experimental: { color: '#78D9EC', label: 'Curious', glow: 'rgba(120, 217, 236, 0.26)' },
  Enthusiastic_Joyful: { color: '#7FCFB6', label: 'Joyful & Energized', glow: 'rgba(127, 207, 182, 0.26)' }
};

const PRESET_DILEMMAS = [
  {
    title: 'Exam Crunch vs Sleep',
    text: 'Kal mera final exam hai aur 40% syllabus bacha hai. Samajh nahi aa raha ki raat bhar padhu ya so jau.',
    tag: 'Academic',
    icon: GraduationCap
  },
  {
    title: 'Coding Burnout',
    text: '8 ghante se continuous coding kar raha hu, bohot thak gaya hu. Break lu ya kaam khatam karke sou?',
    tag: 'Wellbeing',
    icon: Code2
  },
  {
    title: 'Offer A vs Offer B',
    text: 'I have two job offers. Company A pays 20% more, but Company B has better career growth. Which should I choose?',
    tag: 'Career',
    icon: Briefcase
  },
  {
    title: 'Team Conflict',
    text: 'Mera teammate kaam share nahi kar raha aur mera credit le raha hai. Abhi confront karu ya ruku?',
    tag: 'Workplace',
    icon: Users
  }
];

function renderRichText(text) {
  if (!text || typeof text !== 'string') return text;
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#F4F5F7]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={i}>{part}</React.Fragment>;
  });
}

// Signature 4-Point Gemini Sparkle Mark
function GeminiSpark({ className = 'w-5 h-5', spinning = false, idSuffix = 'main' }) {
  const gradId = `gem-spark-${idSuffix}`;
  return (
    <svg
      viewBox="0 0 32 32"
      className={`${className} ${spinning ? 'gem-spark-thinking' : ''} flex-shrink-0`}
      fill="none"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      <path
        d="M16 1.5C16 10.2 21.8 16 30.5 16C21.8 16 16 21.8 16 30.5C16 21.8 10.2 16 1.5 16C10.2 16 16 10.2 16 1.5Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

function getRiskColor(level) {
  switch ((level || '').toLowerCase()) {
    case 'critical':
    case 'high':
      return '#F28B82';
    case 'medium':
      return '#FDD663';
    default:
      return '#6DD58C';
  }
}

// Mouse-tracking CSS vars for crisp hairline spotlight effect
function handleSpotlightMove(e) {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
}

// Precision Braun/Instrument-style ticked radial risk gauge
function TickedRiskGauge({ score = 0, color = '#2DD4BF' }) {
  const totalTicks = 32;
  const activeTicks = Math.round((Math.max(0, Math.min(100, score)) / 100) * totalTicks);
  return (
    <div className="relative w-20 h-20 flex items-center justify-center flex-shrink-0">
      <svg viewBox="0 0 100 100" className="w-full h-full">
        {Array.from({ length: totalTicks }).map((_, i) => {
          const angle = ((i / totalTicks) * 270 - 225) * (Math.PI / 180);
          const x1 = 50 + Math.cos(angle) * 35;
          const y1 = 50 + Math.sin(angle) * 35;
          const x2 = 50 + Math.cos(angle) * 44;
          const y2 = 50 + Math.sin(angle) * 44;
          const isActive = i < activeTicks;
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={isActive ? color : '#333537'}
              strokeWidth={isActive ? 2.6 : 1.8}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <span className="text-lg font-bold font-mono-num text-[#ECEEF2] leading-none">
          {Math.round(score)}
        </span>
        <span className="text-[9px] font-mono text-[#5C6370] mt-0.5">/100</span>
      </div>
    </div>
  );
}

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [isDecisionModalOpen, setIsDecisionModalOpen] = useState(false);
  const [isVoiceLiveOpen, setIsVoiceLiveOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [activeView, setActiveView] = useState('workspace'); // workspace | models | dataset | telemetry
  const [composerMode, setComposerMode] = useState('auto'); // auto | analyze
  const [isListening, setIsListening] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorTab, setInspectorTab] = useState('preview'); // preview | json
  const [dossierVersions, setDossierVersions] = useState([]);
  const [activeVersionIdx, setActiveVersionIdx] = useState(0);
  const [loadingStage, setLoadingStage] = useState(0);
  const [feedbackMap, setFeedbackMap] = useState({});
  const [toastMsg, setToastMsg] = useState(null);
  const [copiedId, setCopiedId] = useState(null);
  const [briefingCopied, setBriefingCopied] = useState(false);
  const [expandedSignals, setExpandedSignals] = useState({});
  const [checkedSteps, setCheckedSteps] = useState({});
  const [historyFilter, setHistoryFilter] = useState('');
  const [recentHistory, setRecentHistory] = useState([]);
  const [lastLatencyMs, setLastLatencyMs] = useState(null);
  const [engineStatus, setEngineStatus] = useState({
    llm_enabled: false,
    quota_exhausted: false,
    provider: 'local_fallback',
    model: 'local_ml_rule_engine'
  });

  const messagesEndRef = useRef(null);
  const chatScrollRef = useRef(null);
  const recognitionRef = useRef(null);
  const inputRef = useRef(null);
  const streamTimerRef = useRef(null);
  const scrollProgress = useScrollProgress(chatScrollRef, `${activeView}-${messages.length}`);

  const showToast = (text) => {
    setToastMsg(text);
    setTimeout(() => setToastMsg((prev) => (prev === text ? null : prev)), 2200);
  };

  // Cycle Perplexity-style live pipeline stages while waiting on backend
  useEffect(() => {
    if (!loading) {
      setLoadingStage(0);
      return;
    }
    setLoadingStage(0);
    const id = setInterval(() => {
      setLoadingStage((s) => (s < 3 ? s + 1 : 3));
    }, 520);
    return () => clearInterval(id);
  }, [loading]);

  // Auto-resize textarea like Claude / ChatGPT composer
  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 132)}px`;
  }, [input]);

  // Cleanup any active streaming timer on unmount
  useEffect(() => {
    return () => {
      if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    };
  }, []);

  // Claude/ChatGPT-style crisp progressive reveal for new assistant replies
  const streamAssistantText = (msgId, fullText) => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    const tokens = (fullText || '').split(/(\s+)/);
    if (tokens.length <= 4) return;
    let idx = 0;
    const step = Math.max(2, Math.ceil(tokens.length / 26));
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, displayContent: tokens.slice(0, step).join(''), streaming: true } : m)));
    idx = step;
    streamTimerRef.current = setInterval(() => {
      idx += step;
      if (idx >= tokens.length) {
        clearInterval(streamTimerRef.current);
        streamTimerRef.current = null;
        setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, displayContent: fullText, streaming: false } : m)));
      } else {
        const partial = tokens.slice(0, idx).join('');
        setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, displayContent: partial, streaming: true } : m)));
      }
    }, 28);
  };

  const getTheme = (emotionName) => EMOTION_THEMES[emotionName] || EMOTION_THEMES.Calm_Focused;

  const fetchStatusAndHistory = () => {
    fetch(apiUrl('/api/conversation/status'))
      .then((r) => r.json())
      .then((res) => {
        if (res.status === 'success' && res.data) setEngineStatus(res.data);
      })
      .catch(() => {});

    fetch(apiUrl('/api/conversation/history?limit=12'))
      .then((r) => r.json())
      .then((res) => {
        if (res.status === 'success' && Array.isArray(res.data)) {
          setRecentHistory(res.data);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    fetchStatusAndHistory();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  // Global Engineer Keyboard Shortcuts: Ctrl/Cmd+K, Ctrl/Cmd+B, Ctrl+Shift+V
  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setSidebarOpen((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        openVoiceLive();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Browser dictation mic button (text input only)
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-IN';
      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        setIsListening(false);
      };
      recognition.onerror = () => setIsListening(false);
      recognition.onend = () => setIsListening(false);
      recognitionRef.current = recognition;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      openVoiceLive();
      return;
    }
    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
      } catch {
        setIsListening(false);
      }
    }
  };

  const openVoiceLive = () => {
    if (window.speechSynthesis) {
      try { window.speechSynthesis.cancel(); } catch {}
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch {}
      setIsListening(false);
    }
    setIsVoiceLiveOpen(true);
  };

  const handleCopyMessage = (id, content) => {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopiedId(id);
    showToast('Message copied to clipboard');
    setTimeout(() => setCopiedId(null), 1600);
  };

  const handleFeedback = (msgId, type) => {
    setFeedbackMap((prev) => ({ ...prev, [msgId]: prev[msgId] === type ? null : type }));
    showToast(type === 'up' ? 'Thanks — marked helpful' : 'Noted — we will improve');
  };

  const handleRegenerate = (assistantMsgId) => {
    if (loading) return;
    const idx = messages.findIndex((m) => m.id === assistantMsgId);
    if (idx <= 0) return;
    const prevUser = [...messages.slice(0, idx)].reverse().find((m) => m.role === 'user');
    if (prevUser) {
      setMessages((prev) => prev.slice(0, idx));
      handleSendMessage(prevUser.content, true);
    }
  };

  const handleCopyBriefing = () => {
    if (!analysisResult) return;
    const ds = analysisResult.decision_support || {};
    const u = analysisResult.what_i_understood || {};
    const lines = [
      `NEURODECIDE // DECISION BRIEFING`,
      `Dilemma: ${u.decision || 'N/A'}`,
      `Emotion: ${analysisResult.emotional_state?.detected_emotion || 'N/A'} (${analysisResult.emotional_state?.confidence_percentage ?? 0}%)`,
      `Cognitive Risk: ${ds.cognitive_risk_level} (${ds.cognitive_risk_score}/100)`,
      `Timing: ${ds.decision_timing_action}`,
      ``,
      `Recommendation:`,
      ds.primary_recommendation || '',
      ``,
      `Action Checklist:`,
      ...(ds.action_checklist || []).map((s, i) => `${i + 1}. ${s}`)
    ].join('\n');
    navigator.clipboard.writeText(lines).catch(() => {});
    setBriefingCopied(true);
    showToast('Decision briefing copied');
    setTimeout(() => setBriefingCopied(false), 1800);
  };

  const handleSendMessage = async (customText = null, isRetry = false) => {
    const textToSend = customText ?? input;
    if (!textToSend.trim() || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    const updatedMessages = isRetry ? messages : [...messages, userMessage];
    if (!isRetry) setMessages(updatedMessages);
    setInput('');
    setLoading(true);
    const t0 = performance.now();

    const endpoint = apiUrl(composerMode === 'analyze' ? '/api/conversation/analyze' : '/api/conversation/chat');

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 28000);
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: updatedMessages.map((m) => ({ role: m.role, content: m.content }))
        })
      });
      clearTimeout(timeoutId);

      const data = await response.json();
      const elapsed = Math.round(performance.now() - t0);
      setLastLatencyMs(elapsed);

      if (response.ok && data.status === 'success' && data.data) {
        const replyId = (Date.now() + 1).toString();
        const assistantReply = {
          id: replyId,
          role: 'assistant',
          content: data.data.message,
          displayContent: '',
          streaming: true,
          emotion: data.data.emotion_analysis,
          hasDecision: !!data.data.analysis,
          understood: data.data.analysis?.what_i_understood || null,
          source: data.data.response_source || 'local_engine',
          model: data.data.llm_model,
          intent: data.data.intent || (data.data.analysis ? 'DECISION_SUPPORT' : 'EMOTIONAL_SUPPORT'),
          latencyMs: elapsed,
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        setMessages((prev) => [...prev, assistantReply]);
        streamAssistantText(replyId, data.data.message);

        if (data.data.analysis) {
          setAnalysisResult(data.data.analysis);
          setDossierVersions((prev) => {
            const next = [...prev, data.data.analysis];
            setActiveVersionIdx(next.length - 1);
            return next;
          });
          setCheckedSteps({});
          setInspectorTab('preview');
          setInspectorOpen(true);
        }
        fetchStatusAndHistory();
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: data?.detail || 'Could not process that message. Please try again.',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content:
            err?.name === 'AbortError'
              ? 'Request timed out. Please retry — fallback models respond immediately.'
              : 'Unable to reach the backend service right now. Please try again in a moment.',
          time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleVoiceTurnComplete = (userText, responseData) => {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newItems = [];
    if (userText && userText.trim()) {
      newItems.push({ id: `${Date.now()}-vu`, role: 'user', content: userText.trim(), time });
    }
    if (responseData?.message) {
      if (typeof responseData.latency_ms === 'number') setLastLatencyMs(responseData.latency_ms);
      newItems.push({
        id: `${Date.now() + 1}-va`,
        role: 'assistant',
        content: responseData.message,
        emotion: responseData.emotion_analysis,
        hasDecision: !!responseData.analysis,
        source: responseData.response_source || 'local_engine',
        model: responseData.llm_model,
        intent: responseData.intent,
        latencyMs: responseData.latency_ms,
        time
      });
    }
    if (newItems.length > 0) setMessages((prev) => [...prev, ...newItems]);
    if (responseData?.analysis) {
      setAnalysisResult(responseData.analysis);
      setCheckedSteps({});
      setInspectorOpen(true);
    }
    fetchStatusAndHistory();
  };

  const handleNewSession = () => {
    if (streamTimerRef.current) clearInterval(streamTimerRef.current);
    setMessages([]);
    setAnalysisResult(null);
    setDossierVersions([]);
    setActiveVersionIdx(0);
    setCheckedSteps({});
    setExpandedSignals({});
    setIsDecisionModalOpen(false);
    inputRef.current?.focus();
    showToast('Started fresh session');
  };

  const handleLoadHistoryItem = (item) => {
    if (!item?.messages?.length) return;
    setMessages(
      item.messages.map((m, idx) => ({
        id: `hist-${item.id}-${idx}`,
        role: m.role,
        content: m.content,
        emotion:
          m.role === 'assistant' && item.detected_emotion
            ? {
                available: true,
                detected_emotion: item.detected_emotion,
                confidence_percentage: Math.round((item.confidence || 0.7) * 100)
              }
            : null,
        hasDecision: m.role === 'assistant' && !!item.recommendation
      }))
    );
    setAnalysisResult(item.recommendation || null);
    setCheckedSteps({});
    setInspectorOpen(!!item.recommendation);
  };

  const filteredHistory = useMemo(() => {
    const q = historyFilter.trim().toLowerCase();
    if (!q) return recentHistory;
    return recentHistory.filter((item) => {
      const firstUser = item.messages?.find((m) => m.role === 'user')?.content || '';
      return firstUser.toLowerCase().includes(q) || (item.detected_emotion || '').toLowerCase().includes(q);
    });
  }, [recentHistory, historyFilter]);

  const latestEmotionMsg = [...messages].reverse().find((m) => m.role === 'assistant' && m.emotion?.available);
  const currentEmotion = latestEmotionMsg?.emotion?.detected_emotion || 'Calm_Focused';
  const currentTheme = getTheme(currentEmotion);
  const confidencePercent = latestEmotionMsg?.emotion?.confidence_percentage || 95.0;

  // Derived inspector fields
  const ds = analysisResult?.decision_support || {};
  const understood = analysisResult?.what_i_understood || {};
  const checklist = ds.action_checklist || [];
  const reasons = Array.isArray(ds.why_this_recommendation) ? ds.why_this_recommendation : [];
  const completedCount = Object.values(checkedSteps).filter(Boolean).length;
  const riskScore = ds.cognitive_risk_score ?? 0;
  const riskColor = getRiskColor(ds.cognitive_risk_level);

  const statusMeta = engineStatus.llm_enabled
    ? { dot: 'bg-[#2DD4BF]', text: 'text-[#2DD4BF]', label: String(engineStatus.provider).toUpperCase() }
    : engineStatus.quota_exhausted
    ? { dot: 'bg-[#E5A93C]', text: 'text-[#E5A93C]', label: 'LOCAL · QUOTA' }
    : { dot: 'bg-[#9299A6]', text: 'text-[#9299A6]', label: 'LOCAL ML' };

  const navItems = [
    { id: 'workspace', label: 'Chat', icon: MessageSquare },
    { id: 'models', label: 'Models & XAI', icon: Layers },
    { id: 'dataset', label: 'Dataset EDA', icon: Database },
    { id: 'telemetry', label: 'Telemetry', icon: Activity }
  ];

  const activeModelShort = engineStatus.llm_enabled
    ? 'NeuroDecide AI'
    : 'Local ML';

  return (
    <div className="flex h-full w-full bg-[#131314] text-[#E3E3E3] overflow-hidden relative">
      {/* Command Palette (Ctrl/Cmd + K) */}
      <CommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        presets={PRESET_DILEMMAS}
        recentHistory={recentHistory}
        hasDecision={!!analysisResult}
        onNewSession={handleNewSession}
        onOpenVoice={openVoiceLive}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onOpenDossier={() => setIsDecisionModalOpen(true)}
        onSelectPreset={(text) => handleSendMessage(text)}
        onLoadHistory={handleLoadHistoryItem}
      />

      {/* Full-Screen Live Voice-to-Voice Expressive Orb */}
      <VoiceLiveModal
        isOpen={isVoiceLiveOpen}
        onClose={() => setIsVoiceLiveOpen(false)}
        messages={messages}
        onTurnComplete={handleVoiceTurnComplete}
        getTheme={getTheme}
        hasDecisionReady={!!analysisResult}
        onOpenDecisionModal={() => setIsDecisionModalOpen(true)}
      />

      {/* Full Explainable Decision Dossier Modal */}
      <DecisionModal3D
        isOpen={isDecisionModalOpen}
        onClose={() => setIsDecisionModalOpen(false)}
        analysisData={analysisResult}
        currentTheme={currentTheme}
      />

      {/* ==================== GEMINI LEFT SIDEBAR (#1E1F20) ==================== */}
      <aside
        className={`${
          sidebarOpen ? 'w-[280px] px-3' : 'w-0 px-0'
        } hidden md:flex flex-col flex-shrink-0 h-full bg-[#1E1F20] transition-all duration-300 ease-out overflow-hidden`}
      >
        {/* Top Row: Menu Collapse */}
        <div className="h-[60px] flex items-center justify-between px-1.5 flex-shrink-0">
          <button
            onClick={() => setSidebarOpen(false)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3] transition-colors"
            title="Collapse menu (Ctrl+B)"
          >
            <PanelLeftClose className="w-[18px] h-[18px]" />
          </button>
          <button
            onClick={() => setIsPaletteOpen(true)}
            className="w-10 h-10 rounded-full flex items-center justify-center text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3] transition-colors"
            title="Search & commands (Ctrl+K)"
          >
            <Search className="w-[18px] h-[18px]" />
          </button>
        </div>

        {/* Iconic Gemini New Chat Pill */}
        <div className="mt-1 mb-5 flex-shrink-0">
          <button
            onClick={handleNewSession}
            className="hover-glint group inline-flex items-center gap-3 h-11 px-4 rounded-full bg-[#282A2C] hover:bg-[#333537] text-[#E3E3E3] text-[13.5px] font-medium"
          >
            <Plus className="w-[18px] h-[18px] text-[#A8C7FA] transition-transform duration-300 group-hover:rotate-90" />
            <span>New chat</span>
          </button>
        </div>

        {/* Scrollable Navigation + Recent Chats */}
        <div className="flex-1 overflow-y-auto space-y-6 pr-0.5">
          {/* Material You Navigation Pills */}
          <div className="space-y-1">
            {navItems.map((nav) => {
              const Icon = nav.icon;
              const active = activeView === nav.id;
              return (
                <button
                  key={nav.id}
                  onClick={() => setActiveView(nav.id)}
                  className={`gem-nav-hover w-full h-10 px-3.5 rounded-full text-left flex items-center gap-3 text-[13.5px] font-medium ${
                    active
                      ? 'bg-[#004A77] text-[#C2E7FF] shadow-[0_4px_16px_-6px_rgba(66,133,244,0.45)]'
                      : 'text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3]'
                  }`}
                >
                  <Icon className="w-[17px] h-[17px] flex-shrink-0" />
                  <span className="truncate">{nav.label}</span>
                </button>
              );
            })}
          </div>

          {/* Recent Conversations */}
          <div className="space-y-2">
            <div className="px-3.5 flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#C4C7C5]">Recent</span>
              {recentHistory.length > 0 && (
                <span className="text-[11px] font-mono-num text-[#8E918F]">{recentHistory.length}</span>
              )}
            </div>

            {recentHistory.length > 3 && (
              <div className="relative px-1">
                <Search className="w-3.5 h-3.5 text-[#8E918F] absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  placeholder="Search chats"
                  className="w-full h-8 pl-9 pr-3 rounded-full bg-[#131314] text-[12px] text-[#E3E3E3] placeholder-[#8E918F] focus:outline-none focus:ring-1 focus:ring-[#A8C7FA]/40"
                />
              </div>
            )}

            <div className="space-y-0.5">
              {filteredHistory.slice(0, 8).map((item) => {
                const firstUser = item.messages?.find((m) => m.role === 'user')?.content || `Session #${item.id}`;
                const emoColor = item.detected_emotion ? getTheme(item.detected_emotion).color : '#8E918F';
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveView('workspace');
                      handleLoadHistoryItem(item);
                    }}
                    className="gem-nav-hover w-full h-9 px-3.5 rounded-full text-left hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#E3E3E3] flex items-center gap-2.5 group"
                  >
                    <MessageSquare className="w-3.5 h-3.5 flex-shrink-0 text-[#8E918F] group-hover:text-[#A8C7FA]" />
                    <span className="text-[13px] truncate flex-1">{firstUser}</span>
                    <span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0 opacity-75"
                      style={{ backgroundColor: emoColor }}
                    />
                  </button>
                );
              })}
              {filteredHistory.length === 0 && (
                <p className="px-3.5 text-[12px] text-[#8E918F]">Your conversations appear here</p>
              )}
            </div>
          </div>
        </div>

        {/* Minimal Gemini Engine Footer */}
        <div className="py-3.5 flex-shrink-0">
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-full bg-[#131314]/60 text-[12px] text-[#C4C7C5]">
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: engineStatus.llm_enabled ? '#6DD58C' : '#FDD663' }}
            />
            <span className="truncate flex-1">{activeModelShort}</span>
            <span className="text-[10px] font-mono text-[#8E918F]">
              {API_BASE_URL ? 'Cloud' : 'Local'}
            </span>
          </div>
        </div>
      </aside>

      {/* ==================== MAIN GEMINI CANVAS (#131314) ==================== */}
      <div className="flex-1 flex flex-col min-w-0 h-full bg-[#131314] relative overflow-hidden">
        {/* Full-screen Interactive Empty Box Grid (lights up white on cursor hover!) */}
        <InteractiveGridBG cellSize={88} gap={6} radius={10} />

        {/* Minimal Borderless Top Header (60px) */}
        <header className="relative h-[60px] px-4 sm:px-5 flex items-center justify-between gap-3 flex-shrink-0 z-20">
          {activeView === 'workspace' && scrollProgress > 0 && (
            <div
              className="scroll-progress-line absolute bottom-0 left-0 h-[2px] pointer-events-none"
              style={{ width: `${scrollProgress}%` }}
            />
          )}

          <div className="flex items-center gap-2 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="hidden md:flex w-10 h-10 rounded-full items-center justify-center text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3] transition-colors"
                title="Expand menu (Ctrl+B)"
              >
                <PanelLeftOpen className="w-[18px] h-[18px]" />
              </button>
            )}

            {/* Clean Gemini Wordmark + Compact Model Pill */}
            <button
              onClick={() => {
                setActiveView('workspace');
                if (messages.length > 0 && activeView === 'workspace') handleNewSession();
              }}
              className="brand-hover flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-[#1E1F20] transition-colors"
            >
              <span className="brand-spark-wrap inline-flex">
                <GeminiSpark className="w-5 h-5" idSuffix="hdr" />
              </span>
              <span className="text-[18px] font-medium tracking-[-0.015em] text-[#E3E3E3]">
                NeuroDecide
              </span>
            </button>

            {latestEmotionMsg && (
              <span
                className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium flex-shrink-0"
                style={{
                  backgroundColor: `${currentTheme.color}1C`,
                  color: currentTheme.color
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: currentTheme.color }} />
                {currentTheme.label} · {confidencePercent}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {analysisResult && (
              <button
                onClick={() => (window.innerWidth >= 1280 ? setInspectorOpen((v) => !v) : setIsDecisionModalOpen(true))}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#004A77] hover:bg-[#005B94] text-[#C2E7FF] text-[12.5px] font-medium transition-colors"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Dossier</span>
              </button>
            )}

            <button
              onClick={openVoiceLive}
              className="hover-glint hidden sm:inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#1E1F20] hover:bg-[#282A2C] border border-white/[0.06] hover:border-[#A8C7FA]/40 text-[#E3E3E3] text-[12.5px] font-medium"
              title="Open Live Voice (Ctrl+Shift+V)"
            >
              <AudioLines className="w-4 h-4 text-[#A8C7FA]" />
              <span>Live</span>
            </button>

            <button
              onClick={handleNewSession}
              className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#C4C7C5] hover:bg-[#282A2C]"
              title="New chat"
            >
              <Plus className="w-5 h-5" />
            </button>

            <button
              onClick={() => setIsPaletteOpen(true)}
              className="icon-pop w-9 h-9 rounded-full bg-gradient-to-br from-[#4285F4] via-[#9B72CB] to-[#D96570] flex items-center justify-center text-[12px] font-semibold text-white shadow-sm hover:shadow-[0_0_18px_rgba(155,114,203,0.65)]"
              title="Quick Commands (Ctrl+K)"
            >
              N
            </button>
          </div>
        </header>

        {/* Compact Mobile Pill Navigation */}
        <nav className="md:hidden relative z-10 flex items-center gap-1.5 px-4 pb-2 overflow-x-auto flex-shrink-0">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeView === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => setActiveView(nav.id)}
                className={`h-8 px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                  active ? 'bg-[#004A77] text-[#C2E7FF]' : 'bg-[#1E1F20] text-[#C4C7C5]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Main Body Split */}
        {activeView === 'models' ? (
          <div className="flex-1 min-h-0 overflow-hidden relative z-10"><ModelLabPanel /></div>
        ) : activeView === 'dataset' ? (
          <div className="flex-1 min-h-0 overflow-hidden relative z-10"><DatasetLabPanel /></div>
        ) : activeView === 'telemetry' ? (
          <div className="flex-1 min-h-0 overflow-hidden relative z-10"><SystemTelemetryPanel /></div>
        ) : (
          <div className="flex-1 flex min-h-0 overflow-hidden relative z-10">
            {/* Chat Column */}
            <div className="flex-1 flex flex-col min-w-0 relative">
              <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 scroll-smooth">
                {messages.length === 0 ? (
                  /* ---- CLEAN GOOGLE GEMINI WELCOME HERO ---- */
                  <div className="max-w-[760px] mx-auto min-h-full flex flex-col items-center justify-center py-8 gap-7">
                    {/* Interactive NEUROBOT MK-IV Companion */}
                    <div className="scale-[0.82] -my-7">
                      <RobotCharacter3D
                        currentTheme={currentTheme}
                        emotionName={currentEmotion}
                        confidence={confidencePercent}
                        isAnalyzing={loading}
                        isListening={isListening}
                        hasDecisionReady={!!analysisResult}
                        onOpenDecisionModal={() => setIsDecisionModalOpen(true)}
                      />
                    </div>

                    {/* Iconic Gemini Gradient Greeting */}
                    <div className="text-center space-y-2 max-w-xl">
                      <h1 className="text-[36px] sm:text-[48px] font-medium tracking-[-0.03em] leading-[1.12] gemini-gradient-text">
                        Hello there
                      </h1>
                      <p className="text-[18px] sm:text-[22px] font-normal tracking-[-0.015em] text-[#8E918F]">
                        How can I help you think clearly today?
                      </p>
                    </div>

                    {/* Signature 4 Rounded Material Suggestion Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 w-full">
                      {PRESET_DILEMMAS.map((preset, idx) => {
                        const Icon = preset.icon;
                        return (
                          <button
                            key={idx}
                            onMouseMove={(e) => handleMorphTilt(e, 12, 6)}
                            onMouseLeave={resetMorphTilt}
                            onClick={() => handleSendMessage(preset.text)}
                            className="gem-card rounded-[20px] p-4 min-h-[156px] text-left flex flex-col justify-between group"
                          >
                            <div className="space-y-1.5 relative z-10 tilt3d-pop">
                              <span className="text-[13.5px] font-medium text-[#E3E3E3] group-hover:text-white leading-snug block transition-colors">
                                {preset.title}
                              </span>
                              <span className="text-[12px] text-[#8E918F] group-hover:text-[#C4C7C5] line-clamp-3 leading-relaxed block transition-colors">
                                {preset.text}
                              </span>
                            </div>
                            <div className="flex justify-end pt-3 relative z-10 tilt3d-pop-lg">
                              <span className="w-9 h-9 rounded-full bg-[#131314] group-hover:bg-[#004A77] flex items-center justify-center text-[#A8C7FA] group-hover:text-[#C2E7FF] transition-all duration-200 group-hover:scale-110 group-hover:-rotate-6 shadow-md group-hover:shadow-[0_0_16px_rgba(66,133,244,0.55)]">
                                <Icon className="w-[17px] h-[17px]" />
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* ---- AIRY GEMINI CONVERSATION THREAD ---- */
                  <div className="max-w-[760px] mx-auto py-8 space-y-8">
                    {messages.map((msg) => {
                      const isUser = msg.role === 'user';
                      const msgTheme = msg.emotion?.detected_emotion
                        ? getTheme(msg.emotion.detected_emotion)
                        : currentTheme;
                      const topProbs = msg.emotion?.sorted_probabilities?.slice(0, 3) || [];
                      const sigOpen = !!expandedSignals[msg.id];

                      if (isUser) {
                        return (
                          <div key={msg.id} className="flex justify-end animate-message">
                            <div className="max-w-[78%] rounded-[24px] rounded-tr-[6px] bg-[#282A2C] px-5 py-3 text-[15px] leading-[1.6] text-[#E3E3E3] whitespace-pre-wrap">
                              {msg.content}
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div key={msg.id} className="flex items-start gap-4 animate-message group">
                          <div className="mt-1">
                            <GeminiSpark
                              className="w-6 h-6"
                              spinning={!!msg.streaming}
                              idSuffix={msg.id}
                            />
                          </div>

                          <div className="flex-1 min-w-0 space-y-2.5">
                            {/* Gemini "Show thinking" Pill */}
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                onClick={() => setExpandedSignals((p) => ({ ...p, [msg.id]: !p[msg.id] }))}
                                className="gem-chip-hover inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E1F20] border border-transparent hover:bg-[#282A2C] text-[12px] text-[#C4C7C5]"
                              >
                                {msg.emotion?.available && (
                                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: msgTheme.color }} />
                                )}
                                <span>
                                  {msg.emotion?.available
                                    ? `${msgTheme.label} · ${msg.emotion.confidence_percentage}%`
                                    : 'Show thinking'}
                                </span>
                                {sigOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                              </button>
                              {msg.latencyMs ? (
                                <span className="text-[11px] font-mono-num text-[#8E918F]">
                                  {(msg.latencyMs / 1000).toFixed(1)}s
                                </span>
                              ) : null}
                            </div>

                            {/* Expanded Reasoning Trace */}
                            {sigOpen && (
                              <div className="rounded-[20px] bg-[#1E1F20] p-4 space-y-3 max-w-lg animate-message">
                                <div className="flex items-center justify-between text-[11px] text-[#8E918F]">
                                  <span className="font-medium text-[#C4C7C5]">Affect &amp; Intent Analysis</span>
                                  <span className="font-mono">
                                    {msg.source?.startsWith('hybrid_llm') ? 'Neural Engine' : 'Local ML'}
                                  </span>
                                </div>

                                {topProbs.length > 0 && (
                                  <div className="space-y-2">
                                    {topProbs.map((p) => {
                                      const pt = getTheme(p.emotion);
                                      return (
                                        <div key={p.emotion} className="space-y-1">
                                          <div className="flex justify-between text-[11.5px]">
                                            <span className="text-[#C4C7C5]">{pt.label}</span>
                                            <span className="font-mono-num text-[#E3E3E3]">{p.percentage}%</span>
                                          </div>
                                          <div className="h-1.5 rounded-full bg-[#282A2C] overflow-hidden">
                                            <div
                                              className="h-full rounded-full transition-all duration-500"
                                              style={{ width: `${Math.max(4, p.percentage)}%`, backgroundColor: pt.color }}
                                            />
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}

                                {Array.isArray(msg.emotion?.key_cues) && msg.emotion.key_cues.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1">
                                    {msg.emotion.key_cues.map((cue, ci) => (
                                      <span key={ci} className="px-2.5 py-0.5 rounded-full bg-[#282A2C] text-[11px] text-[#A8C7FA]">
                                        “{cue}”
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {Array.isArray(msg.understood?.stated_facts) && msg.understood.stated_facts.length > 0 && (
                                  <div className="pt-2 border-t border-white/[0.08] space-y-1">
                                    {msg.understood.stated_facts.map((fact, fi) => (
                                      <div key={fi} className="text-[12px] text-[#C4C7C5] flex items-start gap-2">
                                        <span className="text-[#A8C7FA]">•</span>
                                        <span>{fact}</span>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {/* Borderless Editorial Assistant Reply */}
                            <div className="text-[15.5px] leading-[1.72] text-[#E3E3E3] whitespace-pre-wrap">
                              {renderRichText(
                                msg.displayContent !== undefined && msg.displayContent !== ''
                                  ? msg.displayContent
                                  : msg.content
                              )}
                              {msg.streaming && (
                                <span className="inline-block w-2 h-4 rounded-sm bg-[#A8C7FA] ml-1 align-middle animate-pulse" />
                              )}
                            </div>

                            {/* Decision Dossier CTA Pill */}
                            {msg.hasDecision && (
                              <button
                                onClick={() => setIsDecisionModalOpen(true)}
                                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#004A77]/80 hover:bg-[#004A77] text-[#C2E7FF] text-[13px] font-medium transition-colors"
                              >
                                <ShieldCheck className="w-4 h-4" />
                                <span>Open Decision Dossier</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            )}

                            {/* Clean Gemini Action Row */}
                            <div className="flex items-center gap-1 pt-0.5 text-[#8E918F]">
                              <button
                                onClick={() => handleFeedback(msg.id, 'up')}
                                className={`icon-pop w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#282A2C] ${
                                  feedbackMap[msg.id] === 'up' ? 'text-[#A8C7FA]' : 'hover:text-[#A8C7FA]'
                                }`}
                                title="Good response"
                              >
                                <ThumbsUp className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleFeedback(msg.id, 'down')}
                                className={`icon-pop w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#282A2C] ${
                                  feedbackMap[msg.id] === 'down' ? 'text-[#F28B82]' : 'hover:text-[#F28B82]'
                                }`}
                                title="Bad response"
                              >
                                <ThumbsDown className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleRegenerate(msg.id)}
                                className="icon-pop w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#282A2C] hover:text-[#E3E3E3] hover:rotate-[-45deg]"
                                title="Redo"
                              >
                                <RotateCcw className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleCopyMessage(msg.id, msg.content)}
                                className="icon-pop w-8 h-8 rounded-full flex items-center justify-center hover:bg-[#282A2C] hover:text-[#6DD58C]"
                                title="Copy"
                              >
                                {copiedId === msg.id ? <Check className="w-4 h-4 text-[#6DD58C]" /> : <Copy className="w-4 h-4" />}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {/* Signature Gemini Shimmer Loading Bars */}
                    {loading && (
                      <div className="flex items-start gap-4 animate-message">
                        <div className="mt-1">
                          <GeminiSpark className="w-6 h-6" spinning idSuffix="loading" />
                        </div>
                        <div className="flex-1 space-y-3 pt-1 max-w-xl">
                          <div className="h-3.5 w-[92%] rounded-full gem-thinking-bar" />
                          <div className="h-3.5 w-[74%] rounded-full gem-thinking-bar" style={{ animationDelay: '0.15s' }} />
                          <div className="h-3.5 w-[48%] rounded-full gem-thinking-bar" style={{ animationDelay: '0.3s' }} />
                        </div>
                      </div>
                    )}

                    {/* Clean Follow-Up Pills */}
                    {messages.length > 0 && !loading && messages[messages.length - 1]?.role === 'assistant' && (
                      <div className="flex flex-wrap gap-2 pl-10">
                        {[
                          'Break this into 3 clear steps',
                          'Compare pros & cons',
                          'What should I do first?'
                        ].map((chip) => (
                          <button
                            key={chip}
                            onClick={() => handleSendMessage(chip)}
                            className="gem-chip-hover px-3.5 py-1.5 rounded-full bg-[#1E1F20] hover:bg-[#282A2C] border border-white/[0.06] text-[12.5px] text-[#C4C7C5] hover:text-[#E3E3E3]"
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* ==================== ICONIC FLOATING GEMINI PILL COMPOSER ==================== */}
              <div className="px-4 sm:px-6 pb-4 pt-2 flex-shrink-0">
                <div className="max-w-[760px] mx-auto">
                  {isListening && (
                    <div className="flex items-center justify-center gap-2 mb-2 py-1 px-3 rounded-full bg-[#F28B82]/15 text-[#F28B82] text-[12px] w-fit mx-auto">
                      <span className="w-2 h-2 rounded-full bg-[#F28B82] animate-pulse" />
                      Listening…
                    </div>
                  )}

                  <div className="neon-border-outer">
                    {/* Soft border-only outer neon halo */}
                    <div className="neon-border-ambient" aria-hidden="true">
                      <div className="neon-beam-cw" />
                      <div className="neon-beam-ccw" />
                    </div>
                    {/* Crisp 2px rotating neon border track */}
                    <div className="neon-border-track">
                      <div className="neon-beam-cw" aria-hidden="true" />
                      <div className="neon-beam-ccw" aria-hidden="true" />
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          handleSendMessage();
                        }}
                        className="gem-composer rounded-[28px] px-4 pt-3 pb-2.5 space-y-2"
                      >
                    <textarea
                      ref={inputRef}
                      rows={1}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendMessage();
                        }
                      }}
                      placeholder={
                        composerMode === 'analyze'
                          ? 'Describe any dilemma for a full Decision Dossier…'
                          : 'Ask NeuroDecide'
                      }
                      className="w-full resize-none bg-transparent text-[15px] text-[#E3E3E3] placeholder-[#8E918F] focus:outline-none px-1 max-h-[140px] leading-relaxed"
                      disabled={loading}
                    />

                    <div className="flex items-center justify-between gap-2">
                      {/* Left Tool Chips (like Gemini's Deep Research / Canvas) */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setComposerMode('auto');
                            showToast('Auto routing active');
                          }}
                          className={`h-8 px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                            composerMode === 'auto'
                              ? 'bg-[#282A2C] text-[#E3E3E3]'
                              : 'text-[#8E918F] hover:bg-[#282A2C] hover:text-[#E3E3E3]'
                          }`}
                        >
                          <SlidersHorizontal className="w-3.5 h-3.5" />
                          <span>Auto</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setComposerMode('analyze');
                            showToast('Dossier mode: structured trade-off analysis');
                          }}
                          className={`h-8 px-3 rounded-full text-[12px] font-medium flex items-center gap-1.5 transition-colors ${
                            composerMode === 'analyze'
                              ? 'bg-[#004A77] text-[#C2E7FF]'
                              : 'text-[#8E918F] hover:bg-[#282A2C] hover:text-[#E3E3E3]'
                          }`}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Dossier</span>
                        </button>
                      </div>

                      {/* Right Mic / Live Voice / Send */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={toggleListening}
                          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
                            isListening
                              ? 'bg-[#F28B82] text-[#131314]'
                              : 'text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3]'
                          }`}
                          title="Dictate"
                        >
                          {isListening ? <MicOff className="w-[18px] h-[18px]" /> : <Mic className="w-[18px] h-[18px]" />}
                        </button>

                        {input.trim() ? (
                          <button
                            type="submit"
                            disabled={loading}
                            className="hover-glint w-9 h-9 rounded-full bg-[#A8C7FA] hover:bg-[#C2E7FF] disabled:opacity-50 text-[#062E6F] flex items-center justify-center"
                            title="Send"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={openVoiceLive}
                            className="voice-btn-halo w-9 h-9 rounded-full bg-[#D3E3FD] hover:bg-[#C2E7FF] text-[#041E49] flex items-center justify-center shadow-sm"
                            title="Start Live Voice"
                          >
                            <AudioLines className="w-[18px] h-[18px]" />
                          </button>
                        )}
                      </div>
                    </div>
                  </form>
                    </div>
                  </div>

                  <p className="text-center text-[11px] text-[#8E918F] mt-2.5">
                    NeuroDecide can make mistakes, so double-check important decisions. Non-clinical academic prototype.
                  </p>
                </div>
              </div>
            </div>

            {/* ==================== RIGHT GEMINI CANVAS / DOSSIER PANEL ==================== */}
            {analysisResult && inspectorOpen && (
              <aside className="hidden xl:flex flex-col w-[380px] flex-shrink-0 h-full bg-[#1E1F20] border-l border-white/[0.06] overflow-hidden">
                <div className="h-[60px] px-4 flex items-center justify-between flex-shrink-0 gap-2 border-b border-white/[0.06]">
                  <div className="flex items-center rounded-full bg-[#131314] p-0.5 text-[11.5px] font-medium">
                    <button
                      onClick={() => setInspectorTab('preview')}
                      className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-colors ${
                        inspectorTab === 'preview' ? 'bg-[#282A2C] text-[#E3E3E3]' : 'text-[#8E918F] hover:text-[#E3E3E3]'
                      }`}
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Canvas
                    </button>
                    <button
                      onClick={() => setInspectorTab('json')}
                      className={`px-3 py-1 rounded-full flex items-center gap-1.5 transition-colors ${
                        inspectorTab === 'json' ? 'bg-[#282A2C] text-[#E3E3E3]' : 'text-[#8E918F] hover:text-[#E3E3E3]'
                      }`}
                    >
                      <Code className="w-3.5 h-3.5" />
                      JSON
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    {dossierVersions.length > 1 && (
                      <div className="flex items-center gap-0.5 mr-1 text-[11px] font-mono-num text-[#C4C7C5]">
                        <button
                          disabled={activeVersionIdx <= 0}
                          onClick={() => {
                            const nextIdx = Math.max(0, activeVersionIdx - 1);
                            setActiveVersionIdx(nextIdx);
                            setAnalysisResult(dossierVersions[nextIdx]);
                          }}
                          className="w-6 h-6 rounded-full hover:bg-[#282A2C] flex items-center justify-center disabled:opacity-30"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <span>v{activeVersionIdx + 1}</span>
                        <button
                          disabled={activeVersionIdx >= dossierVersions.length - 1}
                          onClick={() => {
                            const nextIdx = Math.min(dossierVersions.length - 1, activeVersionIdx + 1);
                            setActiveVersionIdx(nextIdx);
                            setAnalysisResult(dossierVersions[nextIdx]);
                          }}
                          className="w-6 h-6 rounded-full hover:bg-[#282A2C] flex items-center justify-center disabled:opacity-30"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    <button
                      onClick={handleCopyBriefing}
                      className="w-8 h-8 rounded-full text-[#C4C7C5] hover:text-[#E3E3E3] hover:bg-[#282A2C] flex items-center justify-center transition-colors"
                      title="Copy briefing"
                    >
                      {briefingCopied ? <Check className="w-4 h-4 text-[#6DD58C]" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      onClick={() => setIsDecisionModalOpen(true)}
                      className="w-8 h-8 rounded-full text-[#C4C7C5] hover:text-[#E3E3E3] hover:bg-[#282A2C] flex items-center justify-center transition-colors"
                      title="Expand full view"
                    >
                      <Maximize2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {inspectorTab === 'json' ? (
                  <div className="flex-1 overflow-y-auto p-4">
                    <pre className="text-[11px] font-mono leading-relaxed text-[#A8C7FA] bg-[#131314] rounded-[20px] p-4 overflow-x-auto">
                      {JSON.stringify(analysisResult, null, 2)}
                    </pre>
                  </div>
                ) : (
                  <div className="flex-1 overflow-y-auto p-5 space-y-5">
                    <div>
                      <span className="text-[11px] font-medium text-[#8E918F]">Decision</span>
                      <h3 className="text-[15px] font-medium text-[#E3E3E3] mt-1 leading-snug">
                        {understood.decision || 'Strategic Decision'}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {understood.task_type && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#282A2C] text-[#C4C7C5]">
                            {understood.task_type}
                          </span>
                        )}
                        {understood.decision_importance && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#282A2C] text-[#FDD663]">
                            {understood.decision_importance} stakes
                          </span>
                        )}
                        {understood.time_pressure_level && (
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#282A2C] text-[#A8C7FA]">
                            {understood.time_pressure_level} urgency
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Risk Card (3D Tilt) */}
                    <div
                      onMouseMove={(e) => handleMorphTilt(e, 9, 4)}
                      onMouseLeave={resetMorphTilt}
                      className="morph-card rounded-[20px] bg-[#282A2C] p-4 flex items-center gap-3.5"
                    >
                      <div className="tilt3d-pop-lg relative z-10">
                        <TickedRiskGauge score={riskScore} color={riskColor} />
                      </div>
                      <div className="min-w-0 tilt3d-pop relative z-10">
                        <span className="text-[11px] text-[#8E918F]">Cognitive Risk</span>
                        <div className="text-[15px] font-medium mt-0.5" style={{ color: riskColor }}>
                          {ds.cognitive_risk_level || 'Medium'} Risk
                        </div>
                        <div className="flex items-center gap-1.5 text-[12px] text-[#C4C7C5] mt-1">
                          <Clock className="w-3.5 h-3.5 text-[#A8C7FA] flex-shrink-0" />
                          <span className="leading-tight">{ds.decision_timing_action}</span>
                        </div>
                      </div>
                    </div>

                    {/* Recommended Strategy (3D Tilt) */}
                    <div
                      onMouseMove={(e) => handleMorphTilt(e, 7, 3)}
                      onMouseLeave={resetMorphTilt}
                      className="morph-card rounded-[20px] bg-[#131314] p-4 space-y-1.5"
                    >
                      <span className="text-[11px] font-medium text-[#A8C7FA] relative z-10 tilt3d-pop block">Recommended Action</span>
                      <p className="text-[13px] text-[#E3E3E3] leading-relaxed relative z-10 tilt3d-pop">
                        {ds.primary_recommendation}
                      </p>
                    </div>

                    {/* Interactive Checklist */}
                    {checklist.length > 0 && (
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between text-[12px]">
                          <span className="font-medium text-[#C4C7C5] flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-[#6DD58C]" />
                            Action plan
                          </span>
                          <span className="font-mono-num text-[#8E918F]">
                            {completedCount}/{checklist.length}
                          </span>
                        </div>
                        <div className="space-y-2">
                          {checklist.map((step, idx) => {
                            const done = !!checkedSteps[idx];
                            return (
                              <button
                                key={idx}
                                onClick={() => setCheckedSteps((p) => ({ ...p, [idx]: !p[idx] }))}
                                className={`gem-nav-hover w-full text-left p-3 rounded-[16px] text-[12.5px] leading-snug flex items-start gap-2.5 ${
                                  done
                                    ? 'bg-[#131314]/60 text-[#8E918F] line-through'
                                    : 'bg-[#282A2C] hover:bg-[#333537] text-[#E3E3E3]'
                                }`}
                              >
                                <span
                                  className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center border flex-shrink-0 ${
                                    done ? 'bg-[#6DD58C] border-[#6DD58C] text-[#131314]' : 'border-[#8E918F]'
                                  }`}
                                >
                                  {done && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                                </span>
                                <span>{step}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Factor Attribution */}
                    {reasons.length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-white/[0.06]">
                        <span className="text-[11px] font-medium text-[#8E918F]">Key factors</span>
                        <div className="space-y-1.5">
                          {reasons.slice(0, 4).map((r, i) => (
                            <div key={i} className="flex items-center justify-between gap-2 text-[12px] px-3 py-2 rounded-[14px] bg-[#282A2C]/70">
                              <span className="text-[#C4C7C5] truncate">{r?.factor}</span>
                              <span className="font-mono text-[#E3E3E3] flex-shrink-0">{r?.value}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </aside>
            )}
          </div>
        )}
      </div>

      {/* Subtle Gemini Snackbar Toast */}
      {toastMsg && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[150] px-4 py-2 rounded-full bg-[#333537] text-[#E3E3E3] text-[12.5px] shadow-xl animate-message">
          {toastMsg}
        </div>
      )}
    </div>
  );
}
