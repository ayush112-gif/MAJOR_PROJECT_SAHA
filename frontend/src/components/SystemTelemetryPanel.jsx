import React, { useState, useEffect, useRef } from 'react';
import { apiUrl } from '../config/api';
import { handleMorphTilt, resetMorphTilt, useScrollProgress, useScrollReveal } from '../hooks/useMotion';
import { Activity, Radio, Database, ArrowRight, Cpu, Volume2, Brain } from 'lucide-react';

export default function SystemTelemetryPanel() {
  const [stats, setStats] = useState(null);
  const [voice, setVoice] = useState(null);
  const [llm, setLlm] = useState(null);
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);
  const scrollPct = useScrollProgress(scrollRef, loading ? 'l' : 'r');
  useScrollReveal(scrollRef, !loading);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(apiUrl('/api/analytics/stats')).then((r) => r.json()).catch(() => null),
      fetch(apiUrl('/api/voice/status')).then((r) => r.json()).catch(() => null),
      fetch(apiUrl('/api/conversation/status')).then((r) => r.json()).catch(() => null)
    ])
      .then(([s, v, l]) => {
        if (!active) return;
        if (s?.status === 'success') setStats(s.data);
        if (v?.status === 'success') setVoice(v.data);
        if (l?.status === 'success') setLlm(l.data);
      })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto space-y-4">
        <div className="h-8 w-64 rounded bg-[#14171D] animate-pulse" />
        <div className="h-64 rounded-xl bg-[#14171D] border border-[#212630] animate-pulse" />
      </div>
    );
  }

  const pipelineStages = [
    { label: 'Client Mic', sub: '16kHz PCM WAV + VAD', icon: Radio, color: '#2DD4BF' },
    { label: 'WebSocket', sub: 'WS /ws/voice', icon: Activity, color: '#E5A93C' },
    { label: 'Backend STT', sub: 'speech_recognition', icon: Volume2, color: '#6E9ECF' },
    { label: 'Affect ML', sub: '15-Class TF-IDF+LogReg', icon: Brain, color: '#E5A93C' },
    { label: 'DSS + LLM', sub: llm?.llm_enabled ? (llm.model || `Hybrid ${llm.provider}`).replace('models/', '') : 'Local Engine', icon: Cpu, color: '#2DD4BF' },
    { label: 'Neural TTS', sub: voice?.default_voice || 'edge-tts', icon: Volume2, color: '#10B981' }
  ];

  const riskDist = stats?.risk_level_distribution || {};
  const emoDist = stats?.emotion_distribution || {};

  return (
    <div ref={scrollRef} className="relative h-full overflow-y-auto px-5 sm:px-8 py-6 scroll-smooth">
      <div className="sticky top-0 -mx-5 sm:-mx-8 -mt-6 mb-5 h-[2px] z-30 pointer-events-none bg-transparent">
        <div className="scroll-progress-line h-full" style={{ width: `${scrollPct}%` }} />
      </div>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="border-b border-[#212630] pb-4">
          <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#2DD4BF] flex items-center gap-1.5">
            <Activity className="w-3 h-3" />
            Live Runtime Telemetry · SQLite & Voice Pipeline
          </div>
          <h2 className="text-xl sm:text-2xl font-semibold text-[#ECEEF2] tracking-tight mt-1">
            System Architecture & Audit Metrics
          </h2>
          <p className="text-xs text-[#9299A6] mt-1">
            Real-time readout of voice pipeline stages, LLM status, and persisted decision audit database.
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Decision Logs', value: stats?.total_decisions ?? 0, sub: 'SQLite decision_logs' },
            { label: 'ML Predictions', value: stats?.total_predictions ?? 0, sub: 'SQLite predictions' },
            { label: 'Avg Risk Index', value: `${stats?.average_risk_score ?? 0}`, sub: '0–100 scale' },
            { label: 'Voice Engine', value: voice?.tts_available ? 'Online' : 'Fallback', sub: voice?.tts_engine || 'browser' }
          ].map((k, i) => (
            <div
              key={i}
              onMouseMove={(e) => handleMorphTilt(e, 7)}
              onMouseLeave={resetMorphTilt}
              className="morph-card scroll-reveal rounded-2xl p-4 space-y-1"
              style={{ transitionDelay: `${i * 75}ms` }}
            >
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#788192] relative z-10">{k.label}</span>
              <div className="text-2xl font-semibold font-mono-num text-[#F3F4F6] relative z-10">{k.value}</div>
              <div className="text-[11px] font-mono text-[#6B7384] relative z-10">{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Live Voice Frame Pipeline Architecture */}
        <div className="morph-panel scroll-reveal rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[#ECEEF2]">
              Pipecat-Inspired Bidirectional Voice Frame Pipeline
            </span>
            <span className="px-2 py-0.5 rounded bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 text-[10px] font-mono text-[#2DD4BF]">
              ACTIVE · /ws/voice
            </span>
          </div>
          <div className="flex flex-wrap lg:flex-nowrap items-center gap-2">
            {pipelineStages.map((s, idx) => {
              const Icon = s.icon;
              return (
                <React.Fragment key={s.label}>
                  <div
                    onMouseMove={(e) => handleMorphTilt(e, 8)}
                    onMouseLeave={resetMorphTilt}
                    className="morph-card flex-1 min-w-[130px] rounded-xl p-3 space-y-1 cursor-default"
                  >
                    <div className="flex items-center gap-2 relative z-10">
                      <Icon className="w-3.5 h-3.5" style={{ color: s.color }} />
                      <span className="text-xs font-semibold text-[#F3F4F6]">{s.label}</span>
                    </div>
                    <div className="text-[10px] font-mono text-[#788192] truncate relative z-10">{s.sub}</div>
                  </div>
                  {idx < pipelineStages.length - 1 && (
                    <div className="hidden lg:flex items-center flex-shrink-0 gap-0.5">
                      <span className="w-4 h-[2px] rounded-full pipeline-flow-dot" />
                      <ArrowRight className="w-3 h-3 text-[#2DD4BF]/80" />
                    </div>
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Bottom Distributions */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="morph-panel scroll-reveal rounded-2xl p-4 space-y-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[#ECEEF2] flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-[#E5A93C]" />
              Logged Risk Level Distribution
            </span>
            <div className="space-y-2">
              {Object.keys(riskDist).length === 0 ? (
                <p className="text-xs text-[#5C6370]">No decision logs recorded yet.</p>
              ) : (
                Object.entries(riskDist).map(([level, cnt]) => (
                  <div key={level} className="flex items-center justify-between text-xs font-mono-num p-2 rounded-lg bg-[#0F1115] border border-[#1E222B]">
                    <span className="text-[#D8DCE3]">{level}</span>
                    <span className="text-[#E5A93C] font-semibold">{cnt}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="morph-panel scroll-reveal rounded-2xl p-4 space-y-3">
            <span className="text-xs font-mono uppercase tracking-wider text-[#ECEEF2]">
              Active Neural Voices & Engine Config
            </span>
            <div className="space-y-1.5 text-xs font-mono">
              <div className="flex justify-between p-2 rounded-lg bg-[#0F1115] border border-[#1E222B]">
                <span className="text-[#5C6370]">LLM Provider</span>
                <span className="text-[#ECEEF2]">{llm?.provider || 'local_fallback'}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#0F1115] border border-[#1E222B]">
                <span className="text-[#5C6370]">LLM Mode</span>
                <span className={llm?.llm_enabled ? 'text-[#2DD4BF]' : 'text-[#E5A93C]'}>{llm?.mode || 'local_only'}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#0F1115] border border-[#1E222B]">
                <span className="text-[#5C6370]">TTS Engine</span>
                <span className="text-[#ECEEF2]">{voice?.tts_engine || 'browser'}</span>
              </div>
              <div className="flex justify-between p-2 rounded-lg bg-[#0F1115] border border-[#1E222B]">
                <span className="text-[#5C6370]">Logged Multimodal Classes</span>
                <span className="text-[#ECEEF2]">{Object.keys(emoDist).length}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

