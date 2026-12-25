import React, { useState, useEffect } from 'react';
import { apiUrl } from '../config/api';
import { 
  Compass, 
  ShieldAlert, 
  CheckSquare, 
  HelpCircle, 
  Clock, 
  AlertOctagon, 
  CheckCircle, 
  Sparkles, 
  BrainCircuit, 
  ArrowRight,
  TrendingDown,
  Target,
  FileCheck2,
  Info
} from 'lucide-react';

export default function DecisionSupportStudio({ initialEmotionData }) {
  const [formData, setFormData] = useState({
    predicted_emotion: initialEmotionData?.emotion || "High_Stress",
    emotion_confidence: initialEmotionData?.confidence || 0.92,
    task_type: initialEmotionData?.context?.task_type || "Strategic_Planning",
    decision_importance: initialEmotionData?.context?.decision_importance || "High",
    time_pressure_level: initialEmotionData?.context?.time_pressure_level || "Immediate",
    work_duration_hours: initialEmotionData?.context?.work_duration_hours || 6.0,
    cognitive_load_index: initialEmotionData?.context?.cognitive_load_index || 8.5,
    user_goal: "Select highest-ROI strategy without impulsive cognitive bias",
    prediction_id: initialEmotionData?.predictionId || null
  });

  const [recommendationResult, setRecommendationResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkedSteps, setCheckedSteps] = useState({});

  useEffect(() => {
    if (initialEmotionData) {
      setFormData(prev => ({
        ...prev,
        predicted_emotion: initialEmotionData.emotion || prev.predicted_emotion,
        emotion_confidence: initialEmotionData.confidence || prev.emotion_confidence,
        prediction_id: initialEmotionData.predictionId || prev.prediction_id,
        ...(initialEmotionData.context || {})
      }));
    }
  }, [initialEmotionData]);

  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: (field === 'work_duration_hours' || field === 'cognitive_load_index' || field === 'emotion_confidence')
        ? parseFloat(value) || 0
        : value
    }));
  };

  const generateRecommendation = async () => {
    try {
      setLoading(true);
      const res = await fetch(apiUrl('/api/decision-support/recommend'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          emotion_probabilities: initialEmotionData?.probabilities || { [formData.predicted_emotion]: formData.emotion_confidence }
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setRecommendationResult(data.data);
        setCheckedSteps({});
      }
    } catch (err) {
      console.error("Decision support error:", err);
    } finally {
      setLoading(false);
    }
  };

  const toggleStep = (index) => {
    setCheckedSteps(prev => ({ ...prev, [index]: !prev[index] }));
  };

  const EMOTION_COLORS = {
    "Calm_Focused": "#10b981",
    "High_Stress": "#ef4444",
    "Fatigued_Burnout": "#f59e0b",
    "Frustrated_Angry": "#f43f5e",
    "Anxious_Uncertain": "#a855f7",
    "Enthusiastic_Joyful": "#06b6d4"
  };

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Compass className="w-8 h-8 text-cyan-400" />
            Contextual Decision-Support Engine
          </h2>
          <p className="text-sm text-slate-400">
            Fusing detected emotional state with situational variables to provide transparent, risk-mitigated decision advice.
          </p>
        </div>
      </div>

      {/* Main Grid: Context Builder & Recommendation Output */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Context Parameters & Affective State */}
        <div className="lg:col-span-5 space-y-6">
          
          <div className="glass-panel p-6 border border-white/10 space-y-5">
            <h3 className="text-base font-bold text-white border-b border-white/10 pb-3 flex items-center gap-2">
              <BrainCircuit className="w-4 h-4 text-indigo-400" /> 1. Affective State Inputs
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Detected Emotional State
                </label>
                <select
                  value={formData.predicted_emotion}
                  onChange={(e) => handleChange("predicted_emotion", e.target.value)}
                  className="glass-input"
                >
                  <option value="Calm_Focused">Calm & Focused</option>
                  <option value="High_Stress">High Stress / Pressure</option>
                  <option value="Fatigued_Burnout">Fatigued / Burnout</option>
                  <option value="Frustrated_Angry">Frustrated / Reactive</option>
                  <option value="Anxious_Uncertain">Anxious / Uncertain</option>
                  <option value="Enthusiastic_Joyful">Enthusiastic / Joyful</option>
                </select>
              </div>

              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                  <span className="font-semibold uppercase tracking-wider">Emotion Confidence</span>
                  <span className="font-mono text-cyan-400 font-bold">{(formData.emotion_confidence * 100).toFixed(1)}%</span>
                </div>
                <input
                  type="range" min="0.5" max="1.0" step="0.01"
                  value={formData.emotion_confidence}
                  onChange={(e) => handleChange("emotion_confidence", e.target.value)}
                  className="w-full accent-cyan-500"
                />
              </div>
            </div>

            <h3 className="text-base font-bold text-white border-b border-white/10 pb-3 pt-2 flex items-center gap-2">
              <Target className="w-4 h-4 text-cyan-400" /> 2. Decision Context & Stakes
            </h3>

            <div className="space-y-4">
              
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  Task Domain / Context
                </label>
                <select
                  value={formData.task_type}
                  onChange={(e) => handleChange("task_type", e.target.value)}
                  className="glass-input"
                >
                  <option value="Strategic_Planning">Strategic Planning</option>
                  <option value="Exam_Assessment">Exam / Assessment</option>
                  <option value="Coding_Debugging">Critical System Architecture / Debugging</option>
                  <option value="Client_Negotiation">High-Stakes Client Negotiation</option>
                  <option value="Financial_Analysis">Financial Investment Decision</option>
                  <option value="Routine_Administration">Routine Administration</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Decision Importance
                  </label>
                  <select
                    value={formData.decision_importance}
                    onChange={(e) => handleChange("decision_importance", e.target.value)}
                    className="glass-input"
                  >
                    <option value="Low">Low (Reversible)</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High (Significant)</option>
                    <option value="Critical">Critical (Irreversible)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Time Pressure / Urgency
                  </label>
                  <select
                    value={formData.time_pressure_level}
                    onChange={(e) => handleChange("time_pressure_level", e.target.value)}
                    className="glass-input"
                  >
                    <option value="Low">Low (Ample time)</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High (Hours)</option>
                    <option value="Immediate">Immediate (&lt; 15 mins)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Work Duration</span>
                    <span className="font-mono text-amber-300 font-bold">{formData.work_duration_hours}h</span>
                  </div>
                  <input
                    type="range" min="0.5" max="12.0" step="0.5"
                    value={formData.work_duration_hours}
                    onChange={(e) => handleChange("work_duration_hours", e.target.value)}
                    className="w-full accent-amber-500"
                  />
                </div>

                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-300">
                    <span>Cognitive Load (1-10)</span>
                    <span className="font-mono text-amber-300 font-bold">{formData.cognitive_load_index}</span>
                  </div>
                  <input
                    type="range" min="1.0" max="10.0" step="0.5"
                    value={formData.cognitive_load_index}
                    onChange={(e) => handleChange("cognitive_load_index", e.target.value)}
                    className="w-full accent-amber-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                  User Objective / Decision Goal
                </label>
                <input
                  type="text"
                  value={formData.user_goal}
                  onChange={(e) => handleChange("user_goal", e.target.value)}
                  placeholder="e.g. Choose between vendor A and B"
                  className="glass-input"
                />
              </div>

            </div>

            <button
              onClick={generateRecommendation}
              disabled={loading}
              className="w-full py-3.5 btn-primary justify-center text-base font-bold shadow-lg shadow-indigo-600/30"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Synthesizing Decision Logic...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5" /> Generate Decision Support Recommendation
                </span>
              )}
            </button>

          </div>

        </div>

        {/* Right Column: Decision Recommendation Card & Explanations */}
        <div className="lg:col-span-7 space-y-6">
          
          {recommendationResult ? (
            <div className="space-y-6 animate-fade-in">
              
              {/* Primary Decision Banner */}
              <div className="glass-panel p-6 border border-indigo-500/30 bg-gradient-to-r from-slate-900/95 to-indigo-950/80 space-y-4">
                
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                  <div className="flex items-center gap-2">
                    <span 
                      className="w-3 h-3 rounded-full animate-ping"
                      style={{ backgroundColor: EMOTION_COLORS[recommendationResult.context_summary.detected_emotion] || "#6366f1" }}
                    />
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                      Cognitive Risk Assessment:
                    </span>
                    <span className={`badge ${
                      recommendationResult.cognitive_risk_level === 'High' ? 'badge-stress' :
                      recommendationResult.cognitive_risk_level === 'Medium' ? 'badge-fatigue' : 'badge-calm'
                    }`}>
                      {recommendationResult.cognitive_risk_level} Risk ({recommendationResult.cognitive_risk_score}/100)
                    </span>
                  </div>

                  <span className="text-xs text-slate-400 font-mono">
                    Log #{recommendationResult.decision_log_id || 'Active'}
                  </span>
                </div>

                {/* Timing Action */}
                <div className="bg-indigo-500/10 border border-indigo-500/30 p-4 rounded-xl space-y-1">
                  <span className="text-[11px] font-bold text-indigo-300 uppercase tracking-widest flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5" /> Recommended Decision Timing Action
                  </span>
                  <h4 className="text-xl font-bold text-white tracking-tight">
                    {recommendationResult.decision_timing_action}
                  </h4>
                </div>

                {/* Core Advice */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                    Actionable Decision Advice
                  </span>
                  <p className="text-slate-200 text-sm md:text-base leading-relaxed bg-slate-950/60 p-4 rounded-xl border border-white/5">
                    {recommendationResult.primary_recommendation}
                  </p>
                </div>

              </div>

              {/* Actionable Step-by-Step Checklist */}
              <div className="glass-panel p-6 border border-white/10 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-white/10">
                  <h4 className="text-base font-bold text-white flex items-center gap-2">
                    <FileCheck2 className="w-5 h-5 text-emerald-400" /> Decision Execution Protocol
                  </h4>
                  <span className="text-xs text-slate-400">
                    {Object.values(checkedSteps).filter(Boolean).length} of {recommendationResult.action_checklist.length} Completed
                  </span>
                </div>

                <div className="space-y-2.5">
                  {recommendationResult.action_checklist.map((step, idx) => {
                    const isDone = !!checkedSteps[idx];
                    return (
                      <div
                        key={idx}
                        onClick={() => toggleStep(idx)}
                        className={`p-3 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                          isDone 
                            ? 'bg-emerald-950/30 border-emerald-500/30 text-emerald-300 line-through opacity-75'
                            : 'bg-slate-900/60 border-white/10 text-slate-200 hover:border-indigo-500/40'
                        }`}
                      >
                        <div className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center transition-colors ${
                          isDone ? 'bg-emerald-500 border-emerald-500 text-slate-950' : 'border-slate-500'
                        }`}>
                          {isDone && <CheckCircle className="w-3.5 h-3.5" />}
                        </div>
                        <span className="text-xs md:text-sm font-medium leading-normal">{step}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Transparent "Why This Recommendation?" Table */}
              <div className="glass-panel p-6 border border-white/10 space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-white/10">
                  <HelpCircle className="w-5 h-5 text-cyan-400" />
                  <h4 className="text-base font-bold text-white">Why This Recommendation? (Transparent Reasoning)</h4>
                </div>

                <div className="divide-y divide-white/5">
                  {recommendationResult.why_this_recommendation.map((factor, idx) => (
                    <div key={idx} className="py-3 flex flex-col md:flex-row md:items-center justify-between gap-2 text-xs">
                      <div className="space-y-0.5">
                        <span className="font-bold text-slate-300 block">{factor.factor}</span>
                        <span className="text-slate-400">{factor.impact}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-white/5 border border-white/10 font-mono text-cyan-300 font-semibold self-start md:self-auto">
                        {factor.value}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="p-3 rounded-lg bg-slate-950/80 border border-white/5 text-[11px] text-slate-400 flex items-start gap-2">
                  <Info className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                  <span>{recommendationResult.disclaimer}</span>
                </div>
              </div>

            </div>
          ) : (
            <div className="glass-panel p-10 border border-white/10 text-center space-y-4 flex flex-col items-center justify-center min-h-[460px]">
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400">
                <Compass className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-white">Ready for Decision Analysis</h4>
                <p className="text-xs text-slate-400 max-w-sm">
                  Configure the affective state & contextual parameters on the left, then click 'Generate Decision Support Recommendation'.
                </p>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
