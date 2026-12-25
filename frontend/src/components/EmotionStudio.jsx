import React, { useState } from 'react';
import { apiUrl } from '../config/api';
import { 
  BrainCircuit, 
  Activity, 
  Heart, 
  Smile, 
  Keyboard, 
  Mic, 
  Clock, 
  Coffee, 
  Sparkles, 
  ArrowRight,
  ShieldAlert,
  Info,
  CheckCircle2
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';

export default function EmotionStudio({ onSendToDecisionSupport }) {
  const [features, setFeatures] = useState({
    heart_rate_bpm: 96.0,
    hrv_sdnn_ms: 25.0,
    skin_conductance_microsiemens: 11.8,
    facial_valence_score: -0.45,
    facial_arousal_score: 0.82,
    typing_speed_wpm: 76.0,
    typing_error_rate: 0.14,
    speech_pitch_hz: 220.0,
    speech_energy_db: 68.0,
    work_duration_hours: 6.0,
    sleep_hours_last_night: 5.0,
    caffeine_intake_mg: 200,
    cognitive_load_index: 8.5,
    task_type: "Strategic_Planning",
    decision_importance: "High",
    time_pressure_level: "High"
  });

  const [selectedModel, setSelectedModel] = useState("Champion Model");
  const [predictionResult, setPredictionResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const PRESETS = [
    {
      label: "🔥 High Stress & Pressure",
      data: {
        heart_rate_bpm: 104.0,
        hrv_sdnn_ms: 22.0,
        skin_conductance_microsiemens: 13.5,
        facial_valence_score: -0.52,
        facial_arousal_score: 0.88,
        typing_speed_wpm: 82.0,
        typing_error_rate: 0.16,
        speech_pitch_hz: 235.0,
        speech_energy_db: 72.0,
        work_duration_hours: 7.0,
        sleep_hours_last_night: 4.8,
        caffeine_intake_mg: 300,
        cognitive_load_index: 9.0,
        task_type: "Strategic_Planning",
        decision_importance: "Critical",
        time_pressure_level: "Immediate"
      }
    },
    {
      label: "🎯 Calm Analytical Focus",
      data: {
        heart_rate_bpm: 66.0,
        hrv_sdnn_ms: 72.0,
        skin_conductance_microsiemens: 3.2,
        facial_valence_score: 0.48,
        facial_arousal_score: 0.32,
        typing_speed_wpm: 68.0,
        typing_error_rate: 0.03,
        speech_pitch_hz: 130.0,
        speech_energy_db: 50.0,
        work_duration_hours: 2.5,
        sleep_hours_last_night: 8.0,
        caffeine_intake_mg: 100,
        cognitive_load_index: 4.0,
        task_type: "Coding_Debugging",
        decision_importance: "Medium",
        time_pressure_level: "Low"
      }
    },
    {
      label: "☕ Fatigued & Burnout",
      data: {
        heart_rate_bpm: 60.0,
        hrv_sdnn_ms: 32.0,
        skin_conductance_microsiemens: 2.2,
        facial_valence_score: -0.60,
        facial_arousal_score: 0.15,
        typing_speed_wpm: 34.0,
        typing_error_rate: 0.22,
        speech_pitch_hz: 105.0,
        speech_energy_db: 40.0,
        work_duration_hours: 9.5,
        sleep_hours_last_night: 4.0,
        caffeine_intake_mg: 400,
        cognitive_load_index: 8.0,
        task_type: "Routine_Administration",
        decision_importance: "High",
        time_pressure_level: "Medium"
      }
    },
    {
      label: "⚡ Frustrated / High Tension",
      data: {
        heart_rate_bpm: 110.0,
        hrv_sdnn_ms: 18.0,
        skin_conductance_microsiemens: 15.2,
        facial_valence_score: -0.78,
        facial_arousal_score: 0.92,
        typing_speed_wpm: 88.0,
        typing_error_rate: 0.24,
        speech_pitch_hz: 260.0,
        speech_energy_db: 80.0,
        work_duration_hours: 5.5,
        sleep_hours_last_night: 5.2,
        caffeine_intake_mg: 250,
        cognitive_load_index: 9.2,
        task_type: "Client_Negotiation",
        decision_importance: "High",
        time_pressure_level: "High"
      }
    },
    {
      label: "🚀 Enthusiastic / High Morale",
      data: {
        heart_rate_bpm: 84.0,
        hrv_sdnn_ms: 60.0,
        skin_conductance_microsiemens: 6.8,
        facial_valence_score: 0.85,
        facial_arousal_score: 0.76,
        typing_speed_wpm: 75.0,
        typing_error_rate: 0.04,
        speech_pitch_hz: 185.0,
        speech_energy_db: 66.0,
        work_duration_hours: 3.0,
        sleep_hours_last_night: 7.5,
        caffeine_intake_mg: 150,
        cognitive_load_index: 5.2,
        task_type: "Strategic_Planning",
        decision_importance: "High",
        time_pressure_level: "Low"
      }
    }
  ];

  const handleInputChange = (field, value) => {
    setFeatures(prev => ({
      ...prev,
      [field]: typeof prev[field] === 'number' ? parseFloat(value) || 0 : value
    }));
  };

  const handleApplyPreset = (preset) => {
    setFeatures(preset.data);
  };

  const runPrediction = async () => {
    try {
      setLoading(true);
      const res = await fetch(apiUrl('/api/predict/emotion'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          features: features,
          model_name: selectedModel === "Champion Model" ? null : selectedModel,
          log_prediction: true
        })
      });
      const data = await res.json();
      if (data.status === 'success') {
        setPredictionResult(data.data);
      }
    } catch (err) {
      console.error("Prediction failed:", err);
    } finally {
      setLoading(false);
    }
  };

  const EMOTION_COLORS = {
    "Calm_Focused": "#10b981",
    "High_Stress": "#ef4444",
    "Fatigued_Burnout": "#f59e0b",
    "Frustrated_Angry": "#f43f5e",
    "Anxious_Uncertain": "#a855f7",
    "Enthusiastic_Joyful": "#06b6d4"
  };

  const probChartData = predictionResult?.sorted_probabilities?.map(p => ({
    emotion: p.emotion.replace('_', ' '),
    rawName: p.emotion,
    percentage: p.percentage,
    color: EMOTION_COLORS[p.emotion] || "#6366f1"
  })) || [];

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      
      {/* Header & Presets */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <BrainCircuit className="w-8 h-8 text-indigo-400" />
            Emotion Recognition Studio
          </h2>
          <p className="text-sm text-slate-400">
            Feed multimodal observations or select presets to run real-time inference & probability calibration.
          </p>
        </div>
      </div>

      {/* Preset Pills */}
      <div className="glass-panel p-4 border border-white/10 space-y-2">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Quick Academic Scenarios:</span>
        <div className="flex flex-wrap gap-2.5 pt-1">
          {PRESETS.map((p, idx) => (
            <button
              key={idx}
              onClick={() => handleApplyPreset(p)}
              className="text-xs px-3.5 py-1.5 rounded-lg bg-white/5 hover:bg-indigo-600/30 hover:border-indigo-500/50 border border-white/10 text-slate-200 transition-all font-medium flex items-center gap-1.5"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid: Input Parameters & Inference Results */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Multimodal Feature Controls */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* Group 1: Physiological */}
          <div className="glass-panel p-5 border border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-indigo-300 border-b border-white/10 pb-2">
              <Heart className="w-4 h-4 text-rose-400" /> 1. Physiological Autonomic Markers
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Heart Rate (BPM)</span>
                  <span className="font-mono text-indigo-300 font-bold">{features.heart_rate_bpm}</span>
                </div>
                <input
                  type="range" min="50" max="135" step="1"
                  value={features.heart_rate_bpm}
                  onChange={(e) => handleInputChange("heart_rate_bpm", e.target.value)}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>HRV SDNN (ms)</span>
                  <span className="font-mono text-indigo-300 font-bold">{features.hrv_sdnn_ms}</span>
                </div>
                <input
                  type="range" min="10" max="100" step="1"
                  value={features.hrv_sdnn_ms}
                  onChange={(e) => handleInputChange("hrv_sdnn_ms", e.target.value)}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>GSR / EDA (µS)</span>
                  <span className="font-mono text-indigo-300 font-bold">{features.skin_conductance_microsiemens}</span>
                </div>
                <input
                  type="range" min="1.0" max="18.0" step="0.1"
                  value={features.skin_conductance_microsiemens}
                  onChange={(e) => handleInputChange("skin_conductance_microsiemens", e.target.value)}
                  className="w-full accent-indigo-500"
                />
              </div>

            </div>
          </div>

          {/* Group 2: Facial Action Units */}
          <div className="glass-panel p-5 border border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-cyan-300 border-b border-white/10 pb-2">
              <Smile className="w-4 h-4 text-cyan-400" /> 2. Facial Action Units & Affect
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Facial Valence (-1.0 to +1.0)</span>
                  <span className="font-mono text-cyan-300 font-bold">{features.facial_valence_score}</span>
                </div>
                <input
                  type="range" min="-1.0" max="1.0" step="0.05"
                  value={features.facial_valence_score}
                  onChange={(e) => handleInputChange("facial_valence_score", e.target.value)}
                  className="w-full accent-cyan-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Facial Arousal (0.0 to 1.0)</span>
                  <span className="font-mono text-cyan-300 font-bold">{features.facial_arousal_score}</span>
                </div>
                <input
                  type="range" min="0.0" max="1.0" step="0.05"
                  value={features.facial_arousal_score}
                  onChange={(e) => handleInputChange("facial_arousal_score", e.target.value)}
                  className="w-full accent-cyan-500"
                />
              </div>

            </div>
          </div>

          {/* Group 3: Behavioral & Acoustic */}
          <div className="glass-panel p-5 border border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-300 border-b border-white/10 pb-2">
              <Keyboard className="w-4 h-4 text-emerald-400" /> 3. Behavioral Dynamics & Voice Acoustics
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Typing Speed (WPM)</span>
                  <span className="font-mono text-emerald-300 font-bold">{features.typing_speed_wpm}</span>
                </div>
                <input
                  type="range" min="20" max="100" step="1"
                  value={features.typing_speed_wpm}
                  onChange={(e) => handleInputChange("typing_speed_wpm", e.target.value)}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Typing Error Rate</span>
                  <span className="font-mono text-emerald-300 font-bold">{(features.typing_error_rate * 100).toFixed(1)}%</span>
                </div>
                <input
                  type="range" min="0.01" max="0.30" step="0.01"
                  value={features.typing_error_rate}
                  onChange={(e) => handleInputChange("typing_error_rate", e.target.value)}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Voice Fundamental Pitch (Hz)</span>
                  <span className="font-mono text-emerald-300 font-bold">{features.speech_pitch_hz}</span>
                </div>
                <input
                  type="range" min="80" max="320" step="5"
                  value={features.speech_pitch_hz}
                  onChange={(e) => handleInputChange("speech_pitch_hz", e.target.value)}
                  className="w-full accent-emerald-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Voice Sound Energy (dB)</span>
                  <span className="font-mono text-emerald-300 font-bold">{features.speech_energy_db}</span>
                </div>
                <input
                  type="range" min="35" max="90" step="1"
                  value={features.speech_energy_db}
                  onChange={(e) => handleInputChange("speech_energy_db", e.target.value)}
                  className="w-full accent-emerald-500"
                />
              </div>

            </div>
          </div>

          {/* Group 4: Contextual & Workload */}
          <div className="glass-panel p-5 border border-white/10 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-300 border-b border-white/10 pb-2">
              <Clock className="w-4 h-4 text-amber-400" /> 4. Context & Workload Indicators
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Work Duration (Hrs)</span>
                  <span className="font-mono text-amber-300 font-bold">{features.work_duration_hours}h</span>
                </div>
                <input
                  type="range" min="0.5" max="12.0" step="0.5"
                  value={features.work_duration_hours}
                  onChange={(e) => handleInputChange("work_duration_hours", e.target.value)}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Prior Sleep (Hrs)</span>
                  <span className="font-mono text-amber-300 font-bold">{features.sleep_hours_last_night}h</span>
                </div>
                <input
                  type="range" min="3.0" max="9.5" step="0.5"
                  value={features.sleep_hours_last_night}
                  onChange={(e) => handleInputChange("sleep_hours_last_night", e.target.value)}
                  className="w-full accent-amber-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span>Cognitive Load (1-10)</span>
                  <span className="font-mono text-amber-300 font-bold">{features.cognitive_load_index}</span>
                </div>
                <input
                  type="range" min="1.0" max="10.0" step="0.5"
                  value={features.cognitive_load_index}
                  onChange={(e) => handleInputChange("cognitive_load_index", e.target.value)}
                  className="w-full accent-amber-500"
                />
              </div>

            </div>
          </div>

          {/* Action Trigger */}
          <button
            onClick={runPrediction}
            disabled={loading}
            className="w-full py-3.5 btn-primary justify-center text-base font-bold shadow-lg shadow-indigo-600/30"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Inferring Emotional State...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <Sparkles className="w-5 h-5" /> Run Emotion Recognition Model
              </span>
            )}
          </button>

        </div>

        {/* Right Column: Prediction Output, Probabilities & XAI */}
        <div className="lg:col-span-5 space-y-6">
          
          {predictionResult ? (
            <div className="space-y-6">
              
              {/* Emotion Badge Card */}
              <div 
                className="glass-panel p-6 border text-center space-y-3 relative overflow-hidden"
                style={{ borderColor: `${EMOTION_COLORS[predictionResult.predicted_emotion]}55` }}
              >
                <div 
                  className="absolute inset-0 opacity-10 pointer-events-none"
                  style={{ backgroundColor: EMOTION_COLORS[predictionResult.predicted_emotion] }}
                />
                
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest">
                  Detected Emotional State
                </span>
                
                <h3 
                  className="text-3xl font-extrabold tracking-tight"
                  style={{ color: EMOTION_COLORS[predictionResult.predicted_emotion] }}
                >
                  {predictionResult.predicted_emotion.replace('_', ' ')}
                </h3>

                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white font-mono text-sm font-semibold">
                  <span>Confidence:</span>
                  <span className="text-emerald-400">{predictionResult.confidence_percentage}%</span>
                </div>

                <p className="text-xs text-slate-400 font-mono">
                  Inference via {predictionResult.model_used}
                </p>
              </div>

              {/* Multi-Class Probability Spectrum */}
              <div className="glass-panel p-5 border border-white/10 space-y-3">
                <div className="flex justify-between items-center pb-2 border-b border-white/10">
                  <h4 className="text-sm font-bold text-white">Probability Distribution</h4>
                  <span className="text-xs text-slate-400">Softmax Spectrum</span>
                </div>

                <div className="space-y-2.5">
                  {predictionResult.sorted_probabilities.map((p, idx) => (
                    <div key={idx} className="space-y-1">
                      <div className="flex justify-between text-xs font-medium">
                        <span className="text-slate-300">{p.emotion.replace('_', ' ')}</span>
                        <span className="text-slate-400 font-mono">{p.percentage}%</span>
                      </div>
                      <div className="w-full bg-slate-800 rounded-full h-2 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${p.percentage}%`,
                            backgroundColor: EMOTION_COLORS[p.emotion] || "#6366f1"
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Explainable AI (XAI) Narrative */}
              <div className="glass-panel p-5 border border-white/10 space-y-3">
                <div className="flex items-center gap-2 text-sm font-bold text-amber-300">
                  <Info className="w-4 h-4" /> Explainable AI (XAI) Attribution
                </div>
                <p className="text-xs text-slate-300 leading-relaxed bg-slate-900/80 p-3 rounded-lg border border-white/5 font-sans">
                  {predictionResult.xai_explanation?.explanation_narrative}
                </p>

                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Top Driving Biomarkers:</span>
                  <div className="space-y-1">
                    {predictionResult.xai_explanation?.top_contributing_features?.slice(0, 3).map((feat, i) => (
                      <div key={i} className="flex items-center justify-between text-xs bg-white/5 px-2.5 py-1.5 rounded">
                        <span className="text-slate-300 font-mono">{feat.feature}</span>
                        <span className="text-indigo-400 font-semibold">{feat.influence}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step Forward to Decision Support */}
              <button
                onClick={() => onSendToDecisionSupport({
                  emotion: predictionResult.predicted_emotion,
                  confidence: predictionResult.confidence,
                  probabilities: predictionResult.probabilities,
                  predictionId: predictionResult.prediction_id,
                  context: {
                    work_duration_hours: features.work_duration_hours,
                    cognitive_load_index: features.cognitive_load_index,
                    task_type: features.task_type,
                    decision_importance: features.decision_importance,
                    time_pressure_level: features.time_pressure_level
                  }
                })}
                className="w-full py-3 btn-secondary justify-center bg-gradient-to-r from-emerald-600/30 to-cyan-600/30 hover:from-emerald-600/50 hover:to-cyan-600/50 border-emerald-500/40 text-white font-bold"
              >
                Pass to Decision-Support Engine <ArrowRight className="w-4 h-4 ml-1.5" />
              </button>

            </div>
          ) : (
            <div className="glass-panel p-10 border border-white/10 text-center space-y-4 flex flex-col items-center justify-center min-h-[420px]">
              <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <BrainCircuit className="w-8 h-8" />
              </div>
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-white">Inference Awaiting Input</h4>
                <p className="text-xs text-slate-400 max-w-xs">
                  Adjust sliders on the left or select a preset above, then click 'Run Emotion Recognition Model'.
                </p>
              </div>
            </div>
          )}

        </div>

      </div>

    </div>
  );
}
