import React, { useState } from 'react';
import {
  X,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Copy,
  Check,
  Download,
  Brain,
  Sparkles,
  ArrowRight
} from 'lucide-react';

export default function DecisionModal3D({
  isOpen,
  onClose,
  analysisData,
  currentTheme
}) {
  const [checkedSteps, setCheckedSteps] = useState({});
  const [copied, setCopied] = useState(false);

  if (!isOpen || !analysisData) return null;

  const ds = analysisData.decision_support || {};
  const understood = analysisData.what_i_understood || {};
  const emotion = analysisData.emotional_state || {};

  const toggleStep = (idx) => {
    setCheckedSteps((prev) => ({
      ...prev,
      [idx]: !prev[idx]
    }));
  };

  const steps = ds.action_checklist || [];
  const completedCount = Object.values(checkedSteps).filter(Boolean).length;
  const progressPercent = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  // Severity color mapping
  const getRiskColor = (level) => {
    switch (level?.toLowerCase()) {
      case 'critical':
        return '#EF4444';
      case 'high':
        return '#F97316';
      case 'medium':
        return '#FBBF24';
      case 'low':
      default:
        return '#10B981';
    }
  };

  const riskScore = ds.cognitive_risk_score ?? 60;
  const riskColor = getRiskColor(ds.cognitive_risk_level);

  // SVG Radial Gauge Geometry
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (riskScore / 100) * circumference;

  const handleCopy = () => {
    const text = `=====================================================
NEURODECIDE AI • COGNITIVE DECISION DOSSIER
=====================================================
Target Dilemma: ${understood.decision || 'N/A'}
Affective State: ${emotion.detected_emotion || 'N/A'} (Confidence: ${emotion.confidence_percentage || 95}%)
Cognitive Risk: ${ds.cognitive_risk_level || 'N/A'} (${riskScore}/100)
Timing Protocol: ${ds.decision_timing_action || 'N/A'}

PRIMARY RECOMMENDATION:
${ds.primary_recommendation || 'N/A'}

ACTION CHECKLIST:
${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

WHY THIS RECOMMENDATION:
${Array.isArray(ds.why_this_recommendation)
  ? ds.why_this_recommendation.map((f) => `- ${f.factor}: ${f.value} — ${f.impact}`).join('\n')
  : (ds.why_this_recommendation || 'N/A')}
=====================================================`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const element = document.createElement('a');
    const file = new Blob([JSON.stringify(analysisData, null, 2)], { type: 'application/json' });
    element.href = URL.createObjectURL(file);
    element.download = `decision-dossier-${Date.now()}.json`;
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-black/75 backdrop-blur-md animate-message">
      
      {/* Classic Architectural Decision Dossier Modal */}
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#0F1115] border border-[#262B36] shadow-[0_32px_90px_rgba(0,0,0,0.88)] text-[#ECEEF2] p-5 sm:p-7 animate-spatial-pop flex flex-col gap-5">
        
        {/* Subtle top accent gradient */}
        <div
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[500px] h-[120px] blur-[80px] opacity-15 pointer-events-none"
          style={{ backgroundColor: riskColor }}
        />

        {/* Modal Header */}
        <div className="relative z-10 flex items-start justify-between gap-4 border-b border-[#1E2434] pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-500/35 flex items-center justify-center">
              <Zap className="w-5 h-5 text-indigo-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono font-semibold tracking-wider text-indigo-400 uppercase">
                  Explainable Decision Dossier
                </span>
                <span className="px-2 py-0.5 text-[10px] font-mono rounded-md bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-medium">
                  Confirmed Dilemma
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-semibold text-white tracking-tight mt-0.5">
                {understood.decision || 'Strategic Decision Evaluation'}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-[#141926] hover:bg-[#1E2538] text-slate-400 hover:text-white transition-colors border border-[#242C40]"
            title="Close Dossier"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3D TELEMETRY ROW: Radial Risk Dial + Timing Action + Dominant Affect */}
        <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-4">
          
          {/* Radial 3D Risk Dial */}
          <div className="md:col-span-5 rounded-2xl p-4 bg-white/[0.03] border border-white/10 flex items-center gap-4">
            <div className="relative w-24 h-24 flex items-center justify-center flex-shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="rgba(255, 255, 255, 0.08)"
                  strokeWidth="8"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke={riskColor}
                  strokeWidth="8"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                  className="transition-all duration-1000 ease-out"
                  style={{ filter: `drop-shadow(0 0 8px ${riskColor})` }}
                />
              </svg>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-xl font-extrabold font-mono text-white leading-none">
                  {riskScore}
                </span>
                <span className="text-[9px] font-mono uppercase text-slate-400 mt-0.5">/100</span>
              </div>
            </div>

            <div className="flex flex-col">
              <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">
                Cognitive Bias Risk
              </span>
              <span
                className="text-base font-bold font-mono uppercase tracking-wide mt-0.5"
                style={{ color: riskColor }}
              >
                {ds.cognitive_risk_level || 'Moderate Risk'}
              </span>
              <p className="text-[11px] text-slate-400 leading-tight mt-1">
                Risk of affective distortion under current cognitive load.
              </p>
            </div>
          </div>

          {/* Tactical Timing Action */}
          <div className="md:col-span-4 rounded-2xl p-4 bg-white/[0.03] border border-white/10 flex flex-col justify-center">
            <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Timing Protocol</span>
            </div>
            <div className="text-sm sm:text-base font-bold text-white mt-1 flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-xl bg-purple-500/15 text-purple-300 border border-purple-500/30">
                {ds.decision_timing_action || 'Evaluate Carefully'}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 mt-2">
              Recommended operational window before final commitment.
            </span>
          </div>

          {/* Affective Stance */}
          <div className="md:col-span-3 rounded-2xl p-4 bg-white/[0.03] border border-white/10 flex flex-col justify-center">
            <span className="text-[10px] font-mono uppercase text-slate-400 tracking-wider">
              Dominant Affect
            </span>
            <span
              className="text-sm font-bold mt-1 flex items-center gap-1.5"
              style={{ color: currentTheme?.color || '#8B5CF6' }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{emotion.detected_emotion?.replace('_', ' ') || 'Calm & Focused'}</span>
            </span>
            <span className="text-[11px] font-mono text-slate-400 mt-1">
              Confidence: {emotion.confidence_percentage || 95}%
            </span>
          </div>

        </div>

        {/* PRIMARY RECOMMENDATION CARD */}
        <div className="relative z-10 rounded-xl p-5 bg-[#121622] border border-indigo-500/25 shadow-sm">
          <div className="flex items-center gap-2 text-[11px] font-mono font-semibold uppercase text-indigo-300 tracking-wider mb-2">
            <Zap className="w-3.5 h-3.5 text-amber-400" />
            <span>Recommended Strategy</span>
          </div>
          <p className="text-sm sm:text-[15px] text-slate-100 font-medium leading-relaxed">
            {ds.primary_recommendation || 'Recommendation being synthesized.'}
          </p>
        </div>

        {/* INTERACTIVE 3D ACTION CHECKLIST */}
        <div className="relative z-10 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              <h3 className="text-sm font-bold uppercase font-mono tracking-wider text-slate-200">
                Action Checklist & Execution Steps
              </h3>
            </div>
            <span className="text-xs font-mono text-indigo-300 font-bold">
              {completedCount} / {steps.length} Completed ({progressPercent}%)
            </span>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-purple-500 to-cyan-500 transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Checklist Items */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-1">
            {steps.map((step, idx) => {
              const isChecked = !!checkedSteps[idx];
              return (
                <div
                  key={idx}
                  onClick={() => toggleStep(idx)}
                  className={`p-3 rounded-2xl border transition-all duration-200 flex items-start gap-3 cursor-pointer select-none ${
                    isChecked
                      ? 'bg-purple-500/10 border-purple-500/40 text-slate-200'
                      : 'bg-white/[0.02] border-white/10 hover:border-white/20 text-slate-300'
                  }`}
                >
                  <div
                    className={`mt-0.5 w-5 h-5 rounded-lg border flex items-center justify-center flex-shrink-0 transition-colors ${
                      isChecked
                        ? 'bg-purple-600 border-purple-600 text-white font-bold'
                        : 'border-white/20 bg-white/5'
                    }`}
                  >
                    {isChecked && <Check className="w-3.5 h-3.5" />}
                  </div>
                  <span className={`text-xs leading-relaxed ${isChecked ? 'line-through text-slate-400' : ''}`}>
                    {step}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* WHY THIS RECOMMENDATION? FACTOR ATTRIBUTION */}
        {ds.why_this_recommendation && (
          <div className="relative z-10 rounded-2xl p-4 bg-white/[0.03] border border-white/10">
            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase text-slate-400 tracking-wider mb-2.5">
              <Brain className="w-3.5 h-3.5 text-indigo-400" />
              <span>Factor Attribution & Reasoning</span>
            </div>
            {Array.isArray(ds.why_this_recommendation) ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {ds.why_this_recommendation.map((item, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-black/30 border border-white/[0.08] flex flex-col gap-0.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-300 font-bold">
                        {item?.factor || 'Factor'}
                      </span>
                      <span className="text-[10px] font-mono text-slate-200 font-semibold">
                        {item?.value || ''}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">
                      {item?.impact || (typeof item === 'string' ? item : '')}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed font-mono">
                {String(ds.why_this_recommendation)}
              </p>
            )}
          </div>
        )}

        {/* BOTTOM ACTION BAR */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
          <div className="flex items-center gap-2">
            <button
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-mono font-semibold transition-all border border-white/10 text-white"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Briefing!' : 'Copy Executive Briefing'}</span>
            </button>

            <button
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-mono font-semibold transition-all border border-white/10 text-white"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download JSON</span>
            </button>
          </div>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#E5A93C] hover:bg-[#EEB74F] text-[#0B0C0E] font-semibold text-xs tracking-wide transition-colors"
          >
            Close & Continue
          </button>
        </div>

      </div>

    </div>
  );
}
