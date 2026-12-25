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

// Refined classic instrument-panel emotion accents (warm, legible, never garish neon)
const EMOTION_THEMES = {
  Calm_Focused: { color: '#2DD4BF', label: 'Calm & Focused', glow: 'rgba(45, 212, 191, 0.30)' },
  High_Stress: { color: '#F05D5E', label: 'High Stress', glow: 'rgba(240, 93, 94, 0.30)' },
  Fatigued_Burnout: { color: '#E5A93C', label: 'Fatigued & Burnout', glow: 'rgba(229, 169, 60, 0.30)' },
  Frustrated_Angry: { color: '#E86A58', label: 'Frustrated & Angry', glow: 'rgba(232, 106, 88, 0.30)' },
  Anxious_Uncertain: { color: '#C9A25B', label: 'Anxious & Uncertain', glow: 'rgba(201, 162, 91, 0.30)' },
  Sad_Demotivated: { color: '#6E9ECF', label: 'Sad & Demotivated', glow: 'rgba(110, 158, 207, 0.30)' },
  Overwhelmed_Chaos: { color: '#E27D8B', label: 'Overwhelmed', glow: 'rgba(226, 125, 139, 0.30)' },
  Hopeful_Confident: { color: '#45B88E', label: 'Hopeful & Confident', glow: 'rgba(69, 184, 142, 0.30)' },
  Guilty_Regretful: { color: '#D9945A', label: 'Guilty & Regretful', glow: 'rgba(217, 148, 90, 0.30)' },
  Bored_Unmotivated: { color: '#8A94A6', label: 'Bored & Unmotivated', glow: 'rgba(138, 148, 166, 0.25)' },
  Lonely_Isolated: { color: '#8C9ED8', label: 'Lonely & Isolated', glow: 'rgba(140, 158, 216, 0.30)' },
  Jealous_Insecure: { color: '#D4B26A', label: 'Insecure', glow: 'rgba(212, 178, 106, 0.30)' },
  Relieved_Grateful: { color: '#7BB661', label: 'Relieved & Grateful', glow: 'rgba(123, 182, 97, 0.30)' },
  Curious_Experimental: { color: '#58B4D1', label: 'Curious', glow: 'rgba(88, 180, 209, 0.30)' },
  Enthusiastic_Joyful: { color: '#39C5A9', label: 'Joyful & Energized', glow: 'rgba(57, 197, 169, 0.30)' }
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

function getRiskColor(level) {
  switch ((level || '').toLowerCase()) {
    case 'critical':
    case 'high':
      return '#F05D5E';
    case 'medium':
      return '#E5A93C';
    default:
      return '#2DD4BF';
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
              stroke={isActive ? color : '#262B36'}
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
              : 'Unable to reach the backend at http://127.0.0.1:8000. Please verify the server is running.',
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
    { id: 'workspace', label: 'Workspace', icon: MessageSquare },
    { id: 'models', label: 'Models & XAI', icon: Layers },
    { id: 'dataset', label: 'Dataset EDA', icon: Database },
    { id: 'telemetry', label: 'Telemetry', icon: Activity }
  ];

  return (
    <div className="flex flex-col h-full w-full canvas-dot-grid film-grain overflow-hidden relative">
      {/* Living Volumetric Aurora Orbs refracting behind frosted glass panels */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div
          className="aurora-orb-1 absolute -top-28 -left-24 w-[460px] h-[460px] rounded-full blur-[125px] opacity-[0.26]"
          style={{ background: 'radial-gradient(circle, #E5A93C 0%, rgba(229,169,60,0.08) 55%, transparent 75%)' }}
        />
        <div
          className="aurora-orb-2 absolute top-[18%] -right-28 w-[520px] h-[520px] rounded-full blur-[135px] opacity-[0.24]"
          style={{ background: 'radial-gradient(circle, #2DD4BF 0%, rgba(45,212,191,0.08) 55%, transparent 75%)' }}
        />
        <div
          className="aurora-orb-3 absolute -bottom-32 left-[34%] w-[440px] h-[440px] rounded-full blur-[130px] opacity-[0.2]"
          style={{ background: 'radial-gradient(circle, #6E9ECF 0%, rgba(110,158,207,0.06) 55%, transparent 75%)' }}
        />
      </div>

      <div className="flex flex-1 min-h-0 w-full overflow-hidden relative z-10">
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

      {/* ==================== LEFT ARCHITECTURAL SIDEBAR ==================== */}
      <aside
        className={`${
          sidebarOpen ? 'w-[264px] translate-x-0' : 'w-0 -translate-x-full border-r-0'
        } hidden md:flex flex-col flex-shrink-0 h-full morph-glass-chrome border-r border-white/[0.08] transition-all duration-300 overflow-hidden`}
      >
        {/* Brand Wordmark */}
        <div className="h-[52px] px-4 flex items-center justify-between border-b border-[#212630] flex-shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="relative w-7 h-7 rounded-[8px] bg-gradient-to-br from-[#1C2028] to-[#0E1015] border border-[#E5A93C]/45 flex items-center justify-center flex-shrink-0 shadow-[0_0_20px_rgba(229,169,60,0.18),inset_0_1px_0_rgba(255,255,255,0.12)]">
              <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#2DD4BF] border-[1.5px] border-[#0F1115]" />
            </div>
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className="font-bold text-[12.5px] tracking-[0.06em] text-[#F3F4F6] truncate">
                NEURODECIDE
              </span>
              <span className="text-[9px] font-mono px-1 py-0.5 rounded bg-[#171B22] border border-[#242934] text-[#E5A93C]/90">
                MK-IV
              </span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="p-1 rounded-md text-[#5C6370] hover:text-[#ECEEF2] hover:bg-[#1A1E26] transition-colors"
            title="Collapse sidebar (Ctrl+B)"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
        </div>

        {/* Primary Action + Quick Command Trigger */}
        <div className="p-3 space-y-2 flex-shrink-0">
          <button
            onClick={handleNewSession}
            className="w-full h-8 px-2.5 rounded-lg bg-[#171B22] hover:bg-[#1E232D] border border-[#2A303C] text-[#ECEEF2] text-xs font-medium flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-3.5 h-3.5 text-[#E5A93C]" />
              New Session
            </span>
            <kbd className="kbd-key">N</kbd>
          </button>
          <button
            onClick={() => setIsPaletteOpen(true)}
            className="w-full h-8 px-2.5 rounded-lg bg-[#12151B] hover:bg-[#171B22] border border-[#212630] text-[#9299A6] hover:text-[#ECEEF2] text-xs flex items-center justify-between transition-colors"
          >
            <span className="flex items-center gap-2">
              <Command className="w-3.5 h-3.5 text-[#5C6370]" />
              Quick Command…
            </span>
            <kbd className="kbd-key">⌘K</kbd>
          </button>
        </div>

        {/* Scrollable Nav, Scenarios & Searchable History */}
        <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-5">
          {/* Multi-View Navigation Rail */}
          <div>
            <div className="px-2 mb-1.5 text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C6370]">
              Navigation
            </div>
            <div className="space-y-0.5">
              {navItems.map((nav) => {
                const Icon = nav.icon;
                const active = activeView === nav.id;
                return (
                  <button
                    key={nav.id}
                    onClick={() => setActiveView(nav.id)}
                    className={`relative w-full px-2.5 py-1.5 rounded-lg text-left transition-all flex items-center gap-2.5 text-xs font-medium border ${
                      active
                        ? 'bg-[#181C24] border-[#2C3340] text-[#F3F4F6] shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]'
                        : 'border-transparent text-[#9299A6] hover:bg-[#151921] hover:text-[#ECEEF2]'
                    }`}
                  >
                    {active && (
                      <span className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-full bg-[#E5A93C]" />
                    )}
                    <Icon className={`w-3.5 h-3.5 flex-shrink-0 ${active ? 'text-[#E5A93C]' : 'text-[#5C6370]'}`} />
                    <span className="truncate flex-1">{nav.label}</span>
                    {nav.id === 'telemetry' && (
                      <span className="text-[8.5px] font-mono px-1 rounded bg-[#2DD4BF]/10 text-[#2DD4BF] border border-[#2DD4BF]/25">
                        LIVE
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="px-2 mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C6370]">
                Scenarios
              </span>
              <span className="text-[9px] font-mono text-[#5C6370]">1–4</span>
            </div>
            <div className="space-y-0.5">
              {PRESET_DILEMMAS.map((preset, idx) => {
                const Icon = preset.icon;
                return (
                  <button
                    key={idx}
                    onClick={() => handleSendMessage(preset.text)}
                    disabled={loading}
                    className="w-full px-2 py-1.5 rounded-lg text-left hover:bg-[#161A22] text-[#9299A6] hover:text-[#ECEEF2] transition-colors flex items-center gap-2.5 group disabled:opacity-50"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#5C6370] group-hover:text-[#E5A93C] flex-shrink-0 transition-colors" />
                    <span className="text-xs font-medium truncate flex-1">{preset.title}</span>
                    <span className="text-[10px] font-mono text-[#5C6370] group-hover:text-[#9299A6]">
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="px-2 mb-1.5 flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#5C6370] flex items-center gap-1.5">
                <History className="w-3 h-3" />
                History
              </span>
              <span className="text-[9px] font-mono-num text-[#5C6370]">{recentHistory.length}</span>
            </div>

            {recentHistory.length > 0 && (
              <div className="relative mb-1.5">
                <Search className="w-3 h-3 text-[#5C6370] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historyFilter}
                  onChange={(e) => setHistoryFilter(e.target.value)}
                  placeholder="Filter sessions…"
                  className="w-full h-7 pl-7 pr-2 rounded-md bg-[#12151B] border border-[#212630] focus:border-[#323947] text-[11px] text-[#ECEEF2] placeholder-[#5C6370] focus:outline-none"
                />
              </div>
            )}

            <div className="space-y-0.5">
              {filteredHistory.slice(0, 7).map((item) => {
                const firstUser = item.messages?.find((m) => m.role === 'user')?.content || `Session #${item.id}`;
                const emoColor = item.detected_emotion ? getTheme(item.detected_emotion).color : '#5C6370';
                return (
                  <button
                    key={item.id}
                    onClick={() => handleLoadHistoryItem(item)}
                    className="w-full px-2 py-1.5 rounded-lg text-left hover:bg-[#161A22] text-[#9299A6] hover:text-[#ECEEF2] transition-colors flex items-center gap-2 group"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                      style={{ backgroundColor: emoColor }}
                    />
                    <span className="text-[11px] truncate flex-1">{firstUser}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Precision Engine Diagnostics Footer */}
        <div className="p-3 border-t border-[#212630] bg-[#0D0F13] flex-shrink-0">
          <div className="rounded-lg bg-[#12151B] border border-[#212630] p-2.5 space-y-1.5 font-mono text-[10px]">
            <div className="flex items-center justify-between">
              <span className="text-[#5C6370] uppercase tracking-wider">Engine</span>
              <span className={`inline-flex items-center gap-1.5 font-semibold ${statusMeta.text}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
                {statusMeta.label}
              </span>
            </div>
            <div className="h-px bg-[#1E222B]" />
            <div className="flex items-center justify-between text-[#9299A6]">
              <span className="text-[#5C6370]">Audio</span>
              <span>WS · edge-tts</span>
            </div>
            <div className="flex items-center justify-between text-[#9299A6]">
              <span className="text-[#5C6370]">Classifier</span>
              <span>15-class NLP</span>
            </div>
            {lastLatencyMs !== null && (
              <div className="flex items-center justify-between text-[#9299A6]">
                <span className="text-[#5C6370]">Last RTT</span>
                <span className="font-mono-num text-[#2DD4BF]">{lastLatencyMs} ms</span>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* ==================== MAIN WORKSPACE ==================== */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Precision 52px Top Frosted Glass Telemetry Bar */}
        <header className="relative h-[52px] px-4 sm:px-5 border-b border-white/[0.08] morph-glass-chrome flex items-center justify-between gap-3 flex-shrink-0 z-20">
          {/* Scroll-Linked Luminous Progress Bar */}
          {activeView === 'workspace' && scrollProgress > 0 && (
            <div
              className="scroll-progress-line absolute bottom-0 left-0 h-[2px] pointer-events-none"
              style={{ width: `${scrollProgress}%` }}
            />
          )}
          <div className="flex items-center gap-2.5 min-w-0">
            {!sidebarOpen && (
              <button
                onClick={() => setSidebarOpen(true)}
                className="hidden md:flex p-1.5 rounded-md text-[#9299A6] hover:text-[#ECEEF2] hover:bg-[#171B22] transition-colors"
                title="Expand sidebar (Ctrl+B)"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}

            <div className="flex items-center gap-1.5 text-xs min-w-0 font-mono">
              <span className="text-[#5C6370] hidden sm:inline">neurodecide</span>
              <span className="text-[#3A4150] hidden sm:inline">/</span>
              <span className="text-[#ECEEF2] font-medium truncate max-w-[240px]">
                {activeView === 'workspace'
                  ? analysisResult
                    ? understood.decision || 'decision-dossier'
                    : 'workspace'
                  : navItems.find((n) => n.id === activeView)?.label.toLowerCase()}
              </span>
            </div>

            {latestEmotionMsg && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-mono-num font-medium border flex-shrink-0"
                style={{
                  backgroundColor: `${currentTheme.color}14`,
                  borderColor: `${currentTheme.color}38`,
                  color: currentTheme.color
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: currentTheme.color }} />
                {currentTheme.label} · {confidencePercent}%
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {lastLatencyMs !== null && (
              <span className="hidden lg:inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#12151B] border border-[#212630] text-[10px] font-mono-num text-[#9299A6]">
                <Activity className="w-3 h-3 text-[#2DD4BF]" />
                {lastLatencyMs}ms
              </span>
            )}

            <button
              onClick={() => setIsPaletteOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#12151B] hover:bg-[#191D25] border border-[#212630] text-[11px] text-[#9299A6] hover:text-[#ECEEF2] transition-colors"
              title="Command Palette"
            >
              <Search className="w-3 h-3" />
              <kbd className="text-[9px] font-mono text-[#5C6370]">⌘K</kbd>
            </button>

            {analysisResult && (
              <button
                onClick={() => (window.innerWidth >= 1280 ? setInspectorOpen((v) => !v) : setIsDecisionModalOpen(true))}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#171B22] hover:bg-[#1F242E] border border-[#2A303C] text-[#ECEEF2] text-[11px] font-medium transition-colors"
              >
                <Zap className="w-3 h-3 text-[#E5A93C]" />
                <span>Dossier</span>
              </button>
            )}

            <button
              onClick={openVoiceLive}
              className="specular-btn group relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-gradient-to-b from-[#EEB84E] to-[#DDA02F] hover:from-[#F4C462] hover:to-[#E5A93C] text-[#0B0C0E] text-[11px] font-semibold shadow-[0_0_24px_rgba(229,169,60,0.28),inset_0_1px_0_rgba(255,255,255,0.48)]"
            >
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#0B0C0E] opacity-50" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#0B0C0E]" />
              </span>
              <AudioLines className="w-3.5 h-3.5" />
              <span>Live Voice</span>
            </button>

            <button
              onClick={handleNewSession}
              className="md:hidden p-1.5 rounded-md text-[#9299A6] hover:text-[#ECEEF2] hover:bg-[#171B22]"
              title="New session"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Compact Mobile View Switcher (visible < md) */}
        <nav className="md:hidden flex items-center gap-1.5 px-3 py-2 border-b border-[#212630] bg-[#0D0F13]/95 overflow-x-auto flex-shrink-0">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const active = activeView === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => setActiveView(nav.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1.5 whitespace-nowrap border transition-colors ${
                  active
                    ? 'bg-[#191D25] border-[#E5A93C]/40 text-[#ECEEF2]'
                    : 'bg-[#12151B] border-[#212630] text-[#9299A6]'
                }`}
              >
                <Icon className={`w-3 h-3 ${active ? 'text-[#E5A93C]' : 'text-[#5C6370]'}`} />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Body Split: Active View (Workspace | Models & XAI | Dataset EDA | Telemetry) */}
        {activeView === 'models' ? (
          <div className="flex-1 min-h-0 overflow-hidden"><ModelLabPanel /></div>
        ) : activeView === 'dataset' ? (
          <div className="flex-1 min-h-0 overflow-hidden"><DatasetLabPanel /></div>
        ) : activeView === 'telemetry' ? (
          <div className="flex-1 min-h-0 overflow-hidden"><SystemTelemetryPanel /></div>
        ) : (
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <div className="flex-1 flex flex-col min-w-0 relative">
            <div ref={chatScrollRef} className="flex-1 overflow-y-auto px-4 sm:px-6 relative z-10 scroll-smooth">
              {messages.length === 0 ? (
                /* ---- HAND-CRAFTED WELCOME HERO ---- */
                <div className="max-w-3xl mx-auto min-h-full flex flex-col items-center justify-center py-8 gap-6">
                  <div className="scale-[0.88] -my-5">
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

                  <div className="text-center space-y-2.5 max-w-xl">
                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#13161C]/90 border border-[#262C38] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] text-[10px] font-mono uppercase tracking-[0.11em] text-[#E5A93C]">
                      <span className="relative flex h-1.5 w-1.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#2DD4BF] opacity-70" />
                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#2DD4BF]" />
                      </span>
                      <span>
                        Affective Intelligence · {engineStatus.llm_enabled ? `${String(engineStatus.model || engineStatus.provider).replace('models/', '')}` : 'Explainable DSS'}
                      </span>
                    </div>
                    <h1 className="text-[28px] sm:text-[38px] font-semibold tracking-[-0.032em] hero-headline-gradient leading-[1.12]">
                      Think clearly under pressure.
                    </h1>
                    <p className="text-[13.5px] sm:text-[14px] text-[#9299A6] leading-relaxed max-w-lg mx-auto">
                      Type or speak live in <span className="text-[#ECEEF2] font-medium">English or Hinglish</span>. Real-time emotion recognition runs on every turn; structured decision dossiers trigger only on genuine trade-offs.
                    </p>
                  </div>

                  {/* Mouse-Spotlight Starter Scenario Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full max-w-2xl">
                    {PRESET_DILEMMAS.map((preset, idx) => {
                      const Icon = preset.icon;
                      return (
                        <button
                          key={idx}
                          onMouseMove={(e) => handleMorphTilt(e, 5.5)}
                          onMouseLeave={resetMorphTilt}
                          onClick={() => handleSendMessage(preset.text)}
                          className="morph-card rounded-2xl p-4 text-left flex flex-col gap-1.5 group cursor-pointer"
                        >
                          <div className="flex items-center justify-between relative z-10">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-[0.08em] text-[#E5A93C]">
                              <span className="text-[#5C6370]">0{idx + 1}</span>
                              <Icon className="w-3.5 h-3.5" />
                              {preset.tag}
                            </span>
                            <span className="flex items-center gap-1 text-[10px] font-mono text-[#5C6370] group-hover:text-[#ECEEF2]">
                              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </div>
                          <span className="text-[13px] font-semibold text-[#ECEEF2] relative z-10">
                            {preset.title}
                          </span>
                          <span className="text-xs text-[#9299A6] line-clamp-2 leading-relaxed relative z-10">
                            {preset.text}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Flagship Benchmark Proof Strip */}
                  <div className="w-full max-w-2xl grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    {[
                      { val: '98.67%', label: 'RF-Tuned Acc', action: () => setActiveView('models') },
                      { val: '15', label: 'Affect Classes', action: () => setActiveView('dataset') },
                      { val: 'WS Live', label: 'Neural Voice', action: openVoiceLive },
                      { val: '0–100', label: 'Risk Scoring', action: () => setActiveView('telemetry') }
                    ].map((stat) => (
                      <button
                        key={stat.label}
                        onMouseMove={(e) => handleMorphTilt(e, 8)}
                        onMouseLeave={resetMorphTilt}
                        onClick={stat.action}
                        className="morph-card rounded-xl px-3.5 py-2.5 text-left group cursor-pointer"
                      >
                        <div className="text-[14px] font-mono-num font-semibold text-[#F3F4F6] group-hover:text-[#E5A93C] transition-colors relative z-10">
                          {stat.val}
                        </div>
                        <div className="text-[9.5px] font-mono uppercase tracking-[0.07em] text-[#788192] relative z-10">
                          {stat.label}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                /* ---- ENGINEERED CONVERSATION THREAD ---- */
                <div className="max-w-3xl mx-auto py-6 space-y-5">
                  {messages.map((msg) => {
                    const isUser = msg.role === 'user';
                    const msgTheme = msg.emotion?.detected_emotion
                      ? getTheme(msg.emotion.detected_emotion)
                      : currentTheme;
                    const topProbs = msg.emotion?.sorted_probabilities?.slice(0, 3) || [];
                    const sigOpen = !!expandedSignals[msg.id];

                    return (
                      <div
                        key={msg.id}
                        className={`flex gap-3 animate-message group ${isUser ? 'justify-end' : 'justify-start'}`}
                      >
                        {!isUser && (
                          <div className="w-7 h-7 rounded-md bg-[#161A22] border border-[#2A303C] flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Sparkles className="w-3.5 h-3.5 text-[#E5A93C]" />
                          </div>
                        )}

                        <div className={`max-w-[82%] space-y-1.5 ${isUser ? 'items-end flex flex-col' : ''}`}>
                          {/* Claude-Style Collapsible Reasoning Trace Accordion */}
                          {!isUser && (
                            <div className="flex flex-wrap items-center gap-2 text-[10.5px]">
                              <span className="font-semibold text-[#ECEEF2]">NeuroBot</span>
                              <button
                                onClick={() => setExpandedSignals((p) => ({ ...p, [msg.id]: !p[msg.id] }))}
                                className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-[#12151B] hover:bg-[#191D25] border border-[#232730] text-[#9299A6] hover:text-[#ECEEF2] font-mono text-[10px] transition-colors"
                                title="Expand reasoning trace & grounding signals"
                              >
                                {msg.emotion?.available && (
                                  <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: msgTheme.color }} />
                                )}
                                <span>
                                  {msg.emotion?.available
                                    ? `${msgTheme.label} · ${msg.emotion.confidence_percentage}%`
                                    : 'Trace'}
                                </span>
                                {msg.intent && (
                                  <span className="text-[#5C6370] hidden sm:inline">
                                    · {msg.intent.toLowerCase().replace('_', ' ')}
                                  </span>
                                )}
                                {msg.latencyMs ? <span className="font-mono-num text-[#2DD4BF]">· {msg.latencyMs}ms</span> : null}
                                {sigOpen ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
                              </button>
                            </div>
                          )}

                          {/* Expanded Reasoning Trace (Intent + Top-3 ML Probs + Grounded Facts + Cues) */}
                          {!isUser && sigOpen && (
                            <div className="rounded-xl bg-[#101318] border border-[#242934] p-3 space-y-2.5 w-full max-w-md animate-message">
                              <div className="flex items-center justify-between text-[9.5px] font-mono uppercase tracking-wider text-[#5C6370]">
                                <span>Reasoning Trace</span>
                                <span className="text-[#9299A6]">
                                  {msg.source?.startsWith('hybrid_llm') ? `hybrid:${msg.model || 'llm'}` : 'local-engine'}
                                </span>
                              </div>

                              {topProbs.length > 0 && (
                                <div className="space-y-1.5">
                                  {topProbs.map((p) => {
                                    const pt = getTheme(p.emotion);
                                    return (
                                      <div key={p.emotion} className="space-y-0.5">
                                        <div className="flex justify-between text-[10.5px] font-mono-num">
                                          <span className="text-[#9299A6]">{pt.label}</span>
                                          <span className="text-[#ECEEF2]">{p.percentage}%</span>
                                        </div>
                                        <div className="h-1 rounded-full bg-[#1E222B] overflow-hidden">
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
                                <div className="pt-2 border-t border-[#1E222B] flex flex-wrap items-center gap-1">
                                  <span className="text-[9.5px] font-mono text-[#5C6370] mr-1">Lexical Cues:</span>
                                  {msg.emotion.key_cues.map((cue, ci) => (
                                    <span key={ci} className="px-1.5 py-0.5 rounded bg-[#171B22] border border-[#262B36] text-[9.5px] font-mono text-[#E5A93C]">
                                      “{cue}”
                                    </span>
                                  ))}
                                </div>
                              )}

                              {Array.isArray(msg.understood?.stated_facts) && msg.understood.stated_facts.length > 0 && (
                                <div className="pt-2 border-t border-[#1E222B] space-y-1">
                                  <span className="text-[9.5px] font-mono uppercase text-[#5C6370] block">Grounded Facts (No Sensor Fabrication)</span>
                                  {msg.understood.stated_facts.map((fact, fi) => (
                                    <div key={fi} className="text-[11px] text-[#9299A6] flex items-start gap-1.5">
                                      <span className="text-[#2DD4BF]">•</span>
                                      <span>{fact}</span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          )}

                          <div
                            className={`rounded-xl px-4 py-3 text-[13.5px] leading-[1.64] whitespace-pre-wrap shadow-[inset_0_1px_0_rgba(255,255,255,0.03)] ${
                              isUser
                                ? 'bg-[#1C212A] border border-[#323947] text-[#F2F3F5]'
                                : 'bg-[#12151B] border border-[#222732] text-[#D8DCE3]'
                            }`}
                          >
                            {isUser
                              ? msg.content
                              : renderRichText(msg.displayContent !== undefined && msg.displayContent !== '' ? msg.displayContent : msg.content)}
                            {!isUser && msg.streaming && (
                              <span className="inline-block w-1.5 h-3.5 bg-[#E5A93C] ml-1 align-middle animate-pulse" />
                            )}

                            {!isUser && msg.hasDecision && (
                              <div className="mt-3 pt-3 border-t border-[#212630] flex items-center justify-between gap-3">
                                <span className="text-[11px] font-mono text-[#9299A6] flex items-center gap-1.5">
                                  <ShieldCheck className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                  Dossier synthesized
                                </span>
                                <button
                                  onClick={() => setIsDecisionModalOpen(true)}
                                  className="px-3 py-1 rounded-md bg-[#E5A93C] hover:bg-[#EEB74F] text-[#0B0C0E] text-[11px] font-semibold transition-colors flex items-center gap-1"
                                >
                                  <span>Inspect Dossier</span>
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Action micro-bar (Copy / Retry / Feedback) like Claude & ChatGPT */}
                          <div className="flex items-center gap-2 px-1 text-[10px] font-mono text-[#5C6370] opacity-65 group-hover:opacity-100 transition-opacity">
                            {msg.time && <span>{msg.time}</span>}
                            {!isUser && (
                              <>
                                <button
                                  onClick={() => handleCopyMessage(msg.id, msg.content)}
                                  className="inline-flex items-center gap-1 hover:text-[#ECEEF2] transition-colors"
                                  title="Copy reply"
                                >
                                  {copiedId === msg.id ? <Check className="w-3 h-3 text-[#2DD4BF]" /> : <Copy className="w-3 h-3" />}
                                </button>
                                <button
                                  onClick={() => handleRegenerate(msg.id)}
                                  className="inline-flex items-center gap-1 hover:text-[#ECEEF2] transition-colors"
                                  title="Regenerate response"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleFeedback(msg.id, 'up')}
                                  className={`hover:text-[#2DD4BF] transition-colors ${feedbackMap[msg.id] === 'up' ? 'text-[#2DD4BF]' : ''}`}
                                  title="Helpful"
                                >
                                  <ThumbsUp className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => handleFeedback(msg.id, 'down')}
                                  className={`hover:text-[#F05D5E] transition-colors ${feedbackMap[msg.id] === 'down' ? 'text-[#F05D5E]' : ''}`}
                                  title="Needs improvement"
                                >
                                  <ThumbsDown className="w-3 h-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        {isUser && (
                          <div className="w-7 h-7 rounded-md bg-[#1D222B] border border-[#323947] flex items-center justify-center flex-shrink-0 mt-0.5">
                            <User className="w-3.5 h-3.5 text-[#E5A93C]" />
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Perplexity-Style Step-by-Step Live Pipeline Trace */}
                  {loading && (
                    <div className="flex items-start gap-3 animate-message">
                      <div className="w-7 h-7 rounded-md bg-[#161A22] border border-[#2A303C] flex items-center justify-center flex-shrink-0">
                        <Sparkles className="w-3.5 h-3.5 text-[#E5A93C] animate-pulse" />
                      </div>
                      <div className="rounded-xl bg-[#11141A] border border-[#232730] px-4 py-3 space-y-1.5 min-w-[260px]">
                        {[
                          'Classifying affect (15-class NLP)',
                          'Routing intent & extracting facts',
                          'Scoring cognitive risk (DSS)',
                          'Synthesizing contextual reply'
                        ].map((stepLabel, sIdx) => {
                          const done = sIdx < loadingStage;
                          const active = sIdx === loadingStage;
                          return (
                            <div key={stepLabel} className="flex items-center gap-2 text-[11px] font-mono">
                              <span
                                className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                                  done
                                    ? 'bg-[#2DD4BF]'
                                    : active
                                    ? 'bg-[#E5A93C] animate-pulse'
                                    : 'bg-[#2A303C]'
                                }`}
                              />
                              <span className={done ? 'text-[#2DD4BF]' : active ? 'shimmer-text font-medium' : 'text-[#5C6370]'}>
                                {stepLabel}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {messages.length > 0 && !loading && messages[messages.length - 1]?.role === 'assistant' && (
                    <div className="flex flex-wrap gap-1.5 pl-10 pt-1">
                      {[
                        'Break this into 3 clear steps',
                        'Compare pros & cons for me',
                        'What should I prioritize first?'
                      ].map((chip) => (
                        <button
                          key={chip}
                          onClick={() => handleSendMessage(chip)}
                          className="px-2.5 py-1 rounded-full bg-[#12151B] hover:bg-[#191D25] border border-[#232730] hover:border-[#E5A93C]/40 text-[11px] text-[#9299A6] hover:text-[#ECEEF2] transition-colors"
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

            {/* Tactile Bottom Command Composer */}
            <div className="px-4 sm:px-6 pb-4 pt-2 flex-shrink-0 relative z-10 bg-gradient-to-t from-[#0B0C0E] via-[#0B0C0E]/95 to-transparent">
              <div className="max-w-3xl mx-auto">
                {isListening && (
                  <div className="flex items-center justify-center gap-2 mb-2 py-1 px-3 rounded-md bg-[#F05D5E]/10 border border-[#F05D5E]/30 text-[#F05D5E] text-[11px] font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#F05D5E] animate-pulse" />
                    Dictating…
                  </div>
                )}

                {/* AI-Native Multi-Mode Composer (Auto-Expanding + Mode Switcher) */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className={`morph-glass hairline-top rounded-2xl p-2 transition-all space-y-2 ${
                    composerMode === 'analyze'
                      ? '!border-[#E5A93C]/55 ring-2 ring-[#E5A93C]/15'
                      : 'focus-within:!border-[#E5A93C]/55 focus-within:ring-2 focus-within:ring-[#E5A93C]/12'
                  }`}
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
                        ? 'Describe any situation to force a full Decision Dossier analysis…'
                        : 'Ask anything or describe a dilemma in English / Hinglish…'
                    }
                    className="w-full resize-none bg-transparent text-[13.5px] text-[#ECEEF2] placeholder-[#5C6370] focus:outline-none px-2 pt-1 max-h-[132px] leading-relaxed"
                    disabled={loading}
                  />

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#1D212A]">
                    {/* Mode Pills (Perplexity / Claude Pattern) */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setComposerMode('auto');
                          showToast('Auto mode: smart 4-tier routing');
                        }}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-mono flex items-center gap-1 transition-colors border ${
                          composerMode === 'auto'
                            ? 'bg-[#1D222B] border-[#323947] text-[#ECEEF2]'
                            : 'border-transparent text-[#5C6370] hover:text-[#9299A6]'
                        }`}
                      >
                        <SlidersHorizontal className="w-3 h-3" />
                        Auto
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setComposerMode('analyze');
                          showToast('Force Analyze: always synthesize Decision Dossier');
                        }}
                        className={`px-2 py-1 rounded-md text-[10.5px] font-mono flex items-center gap-1 transition-colors border ${
                          composerMode === 'analyze'
                            ? 'bg-[#E5A93C]/12 border-[#E5A93C]/40 text-[#E5A93C]'
                            : 'border-transparent text-[#5C6370] hover:text-[#9299A6]'
                        }`}
                      >
                        <Zap className="w-3 h-3" />
                        Force Dossier
                      </button>
                    </div>

                    {/* Right Action Controls */}
                    <div className="flex items-center gap-1.5">
                      {input.trim() && (
                        <span className="hidden sm:inline text-[9.5px] font-mono-num text-[#5C6370] px-1">
                          {input.trim().split(/\s+/).length}w
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={toggleListening}
                        className={`p-1.5 rounded-lg transition-colors ${
                          isListening
                            ? 'bg-[#F05D5E] text-white'
                            : 'text-[#9299A6] hover:text-[#ECEEF2] hover:bg-[#1A1E26]'
                        }`}
                        title="Voice dictation"
                      >
                        {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                      </button>
                      <button
                        type="button"
                        onClick={openVoiceLive}
                        className="relative p-1.5 rounded-lg bg-[#1A1E26] hover:bg-[#232833] border border-[#2D3442] text-[#E5A93C] transition-colors"
                        title="Live Voice-to-Voice (Ctrl+Shift+V)"
                      >
                        <AudioLines className="w-4 h-4" />
                        <span className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-[#2DD4BF]" />
                      </button>
                      <button
                        type="submit"
                        disabled={!input.trim() || loading}
                        className="specular-btn px-3.5 py-1.5 rounded-lg bg-gradient-to-b from-[#EEB84E] to-[#DDA02F] disabled:bg-none disabled:bg-[#1B1F27] disabled:text-[#5C6370] text-[#0B0C0E] text-xs font-semibold flex items-center gap-1.5 shadow-[0_4px_16px_rgba(229,169,60,0.25)] disabled:shadow-none"
                      >
                        <span>Send</span>
                        <Send className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </form>

                <div className="flex items-center justify-center gap-4 text-[10px] font-mono text-[#5C6370] mt-2">
                  <span><kbd className="kbd-key">↵</kbd> send</span>
                  <span><kbd className="kbd-key">⌘K</kbd> commands</span>
                  <span><kbd className="kbd-key">⌃⇧V</kbd> live voice</span>
                  <span className="hidden sm:inline">academic prototype · non-clinical</span>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== RIGHT PRECISION DECISION INSPECTOR ==================== */}
          {analysisResult && inspectorOpen && (
            <aside className="hidden xl:flex flex-col w-[356px] flex-shrink-0 h-full morph-glass-chrome border-l border-white/[0.08] overflow-hidden">
              <div className="h-[52px] px-3 border-b border-[#212630] flex items-center justify-between flex-shrink-0 gap-2">
                {/* Claude Artifacts Style Preview / JSON Toggle */}
                <div className="flex items-center rounded-md bg-[#14171D] border border-[#232730] p-0.5 text-[10px] font-mono">
                  <button
                    onClick={() => setInspectorTab('preview')}
                    className={`px-2 py-1 rounded flex items-center gap-1 transition-colors ${
                      inspectorTab === 'preview' ? 'bg-[#212630] text-[#ECEEF2]' : 'text-[#5C6370] hover:text-[#9299A6]'
                    }`}
                  >
                    <Eye className="w-3 h-3" />
                    Preview
                  </button>
                  <button
                    onClick={() => setInspectorTab('json')}
                    className={`px-2 py-1 rounded flex items-center gap-1 transition-colors ${
                      inspectorTab === 'json' ? 'bg-[#212630] text-[#ECEEF2]' : 'text-[#5C6370] hover:text-[#9299A6]'
                    }`}
                  >
                    <Code className="w-3 h-3" />
                    JSON
                  </button>
                </div>

                {/* Version Carousel */}
                <div className="flex items-center gap-1">
                  {dossierVersions.length > 1 && (
                    <div className="flex items-center gap-0.5 mr-1 text-[10px] font-mono-num text-[#9299A6]">
                      <button
                        disabled={activeVersionIdx <= 0}
                        onClick={() => {
                          const nextIdx = Math.max(0, activeVersionIdx - 1);
                          setActiveVersionIdx(nextIdx);
                          setAnalysisResult(dossierVersions[nextIdx]);
                        }}
                        className="p-0.5 rounded hover:bg-[#1A1E26] disabled:opacity-30"
                      >
                        <ChevronLeft className="w-3 h-3" />
                      </button>
                      <span>v{activeVersionIdx + 1}/{dossierVersions.length}</span>
                      <button
                        disabled={activeVersionIdx >= dossierVersions.length - 1}
                        onClick={() => {
                          const nextIdx = Math.min(dossierVersions.length - 1, activeVersionIdx + 1);
                          setActiveVersionIdx(nextIdx);
                          setAnalysisResult(dossierVersions[nextIdx]);
                        }}
                        className="p-0.5 rounded hover:bg-[#1A1E26] disabled:opacity-30"
                      >
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                  <button
                    onClick={handleCopyBriefing}
                    className="p-1.5 rounded-md text-[#9299A6] hover:text-[#ECEEF2] hover:bg-[#1A1E26] transition-colors"
                    title="Copy executive briefing"
                  >
                    {briefingCopied ? <Check className="w-3.5 h-3.5 text-[#2DD4BF]" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => setIsDecisionModalOpen(true)}
                    className="p-1.5 rounded-md text-[#9299A6] hover:text-[#ECEEF2] hover:bg-[#1A1E26] transition-colors"
                    title="Expand full modal"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {inspectorTab === 'json' ? (
                <div className="flex-1 overflow-y-auto p-3">
                  <pre className="text-[10.5px] font-mono leading-relaxed text-[#2DD4BF] bg-[#0B0D11] border border-[#212630] rounded-xl p-3 overflow-x-auto">
                    {JSON.stringify(analysisResult, null, 2)}
                  </pre>
                </div>
              ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                <div>
                  <span className="text-[9.5px] font-mono uppercase tracking-[0.1em] text-[#5C6370]">
                    Core Dilemma
                  </span>
                  <h3 className="text-[13.5px] font-semibold text-[#ECEEF2] mt-1 leading-snug">
                    {understood.decision || 'Strategic Decision'}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {understood.task_type && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-mono bg-[#171B22] border border-[#262B36] text-[#9299A6]">
                        {understood.task_type}
                      </span>
                    )}
                    {understood.decision_importance && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-mono bg-[#171B22] border border-[#262B36] text-[#E5A93C]">
                        Stakes: {understood.decision_importance}
                      </span>
                    )}
                    {understood.time_pressure_level && (
                      <span className="px-1.5 py-0.5 rounded text-[9.5px] font-mono bg-[#171B22] border border-[#262B36] text-[#2DD4BF]">
                        Urgency: {understood.time_pressure_level}
                      </span>
                    )}
                  </div>
                </div>

                {/* Precision Ticked Risk Dial */}
                <div className="rounded-xl bg-[#14171D] border border-[#212630] p-3 flex items-center gap-3">
                  <TickedRiskGauge score={riskScore} color={riskColor} />
                  <div className="min-w-0">
                    <span className="text-[9.5px] font-mono uppercase tracking-wider text-[#5C6370]">
                      Cognitive Risk Index
                    </span>
                    <div className="text-sm font-semibold mt-0.5" style={{ color: riskColor }}>
                      {ds.cognitive_risk_level || 'Medium'} Risk
                    </div>
                    <div className="flex items-center gap-1.5 text-[11px] text-[#9299A6] mt-1">
                      <Clock className="w-3 h-3 text-[#E5A93C] flex-shrink-0" />
                      <span className="leading-tight">{ds.decision_timing_action}</span>
                    </div>
                  </div>
                </div>

                {/* Strategy */}
                <div className="rounded-xl bg-[#14171D] border border-[#E5A93C]/25 p-3.5 space-y-1.5">
                  <span className="text-[9.5px] font-mono uppercase tracking-[0.1em] text-[#E5A93C] font-semibold">
                    Recommended Action
                  </span>
                  <p className="text-xs text-[#ECEEF2] leading-relaxed">
                    {ds.primary_recommendation}
                  </p>
                </div>

                {/* Checklist */}
                {checklist.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[9.5px] font-mono uppercase tracking-[0.1em] text-[#9299A6] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
                        Execution Protocol
                      </span>
                      <span className="text-[10px] font-mono-num text-[#ECEEF2]">
                        {completedCount}/{checklist.length}
                      </span>
                    </div>
                    <div className="h-1 rounded-full bg-[#1F242E] overflow-hidden">
                      <div
                        className="h-full bg-[#2DD4BF] transition-all duration-300"
                        style={{ width: `${checklist.length ? (completedCount / checklist.length) * 100 : 0}%` }}
                      />
                    </div>
                    <div className="space-y-1.5">
                      {checklist.map((step, idx) => {
                        const done = !!checkedSteps[idx];
                        return (
                          <button
                            key={idx}
                            onClick={() => setCheckedSteps((p) => ({ ...p, [idx]: !p[idx] }))}
                            className={`w-full text-left p-2.5 rounded-lg border text-[11px] leading-snug flex items-start gap-2.5 transition-colors ${
                              done
                                ? 'bg-[#121619] border-[#2DD4BF]/25 text-[#5C6370] line-through'
                                : 'bg-[#14171D] border-[#212630] hover:border-[#323947] text-[#D8DCE3]'
                            }`}
                          >
                            <span
                              className={`mt-0.5 w-3.5 h-3.5 rounded-[4px] flex items-center justify-center border flex-shrink-0 ${
                                done ? 'bg-[#2DD4BF] border-[#2DD4BF] text-[#0B0C0E]' : 'border-[#384050]'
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

                {/* Inline Factor Attribution */}
                {reasons.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#212630]">
                    <span className="text-[9.5px] font-mono uppercase tracking-[0.1em] text-[#5C6370]">
                      XAI Factor Attribution
                    </span>
                    <div className="space-y-1.5">
                      {reasons.slice(0, 4).map((r, i) => (
                        <div key={i} className="p-2 rounded-lg bg-[#12151B] border border-[#1E222B]">
                          <div className="flex items-center justify-between gap-2 text-[10px] font-mono">
                            <span className="text-[#9299A6] truncate">{r?.factor}</span>
                            <span className="text-[#ECEEF2] flex-shrink-0">{r?.value}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => setIsDecisionModalOpen(true)}
                  className="w-full py-2 rounded-lg bg-[#1A1E26] hover:bg-[#232833] border border-[#2D3442] text-[#ECEEF2] text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                >
                  <Maximize2 className="w-3.5 h-3.5 text-[#E5A93C]" />
                  <span>Open Full Report Modal</span>
                </button>
              </div>
              )}
            </aside>
          )}
        </div>
        )}
      </div>
      </div>

      {/* Precision VS-Code / Linear Style Frosted Bottom Status Bar */}
      <footer className="h-[26px] px-3 sm:px-4 morph-glass-chrome border-t border-white/[0.08] flex items-center justify-between text-[10px] font-mono text-[#788192] flex-shrink-0 z-30">
        <div className="flex items-center gap-3 overflow-hidden">
          <span className="inline-flex items-center gap-1.5 text-[#9299A6]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF]" />
            {API_BASE_URL ? 'Render API' : 'Local :8000'}
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
            WS /ws/voice
          </span>
          <span className={`inline-flex items-center gap-1.5 ${statusMeta.text}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dot}`} />
            {engineStatus.llm_enabled && engineStatus.model
              ? String(engineStatus.model).replace('models/', '')
              : statusMeta.label}
          </span>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <button onClick={() => setActiveView('models')} className="hidden md:inline hover:text-[#ECEEF2] transition-colors">
            RF-Tuned 98.67%
          </button>
          <span className="hidden lg:inline">15 Affect Classes</span>
          {lastLatencyMs !== null && (
            <span className="font-mono-num text-[#2DD4BF]">{lastLatencyMs}ms</span>
          )}
          <button onClick={() => setIsPaletteOpen(true)} className="text-[#9299A6] hover:text-[#E5A93C] transition-colors">
            ⌘K
          </button>
        </div>
      </footer>

      {/* Non-blocking micro-toast notification */}
      {toastMsg && (
        <div className="fixed bottom-10 right-5 z-[150] px-3.5 py-2 rounded-lg bg-[#171B22] border border-[#2E3543] shadow-2xl text-xs font-mono text-[#ECEEF2] flex items-center gap-2 animate-message">
          <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF]" />
          {toastMsg}
        </div>
      )}
    </div>
  );
}
