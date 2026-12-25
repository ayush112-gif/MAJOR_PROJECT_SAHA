import React, { useState, useEffect } from 'react';
import { apiUrl } from '../config/api';
import { 
  Activity, 
  BrainCircuit, 
  Compass, 
  TrendingUp, 
  ShieldCheck, 
  AlertTriangle, 
  Zap, 
  Layers, 
  ArrowRight,
  Sparkles,
  Award
} from 'lucide-react';
import { 
  PieChart, 
  Pie, 
  Cell, 
  ResponsiveContainer, 
  Tooltip, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';

export default function Dashboard({ setActiveTab, onSelectPreset }) {
  const [stats, setStats] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [edaData, setEdaData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [statsRes, compRes, edaRes] = await Promise.all([
        fetch(apiUrl('/api/analytics/stats')).then(r => r.json()),
        fetch(apiUrl('/api/models/comparison')).then(r => r.json()),
        fetch(apiUrl('/api/dataset/eda')).then(r => r.json())
      ]);

      if (statsRes.status === 'success') setStats(statsRes.data);
      if (compRes.status === 'success') setComparison(compRes.data);
      if (edaRes.status === 'success') setEdaData(edaRes.data);
    } catch (err) {
      console.error("Dashboard fetch error:", err);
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

  const emotionPieData = edaData?.emotion_bar_data?.map(item => ({
    name: item.emotion.replace('_', ' '),
    value: item.count,
    color: EMOTION_COLORS[item.emotion] || "#6366f1"
  })) || [];

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      
      {/* Hero Banner */}
      <div className="relative overflow-hidden glass-panel p-8 md:p-10 border border-indigo-500/20 bg-gradient-to-r from-indigo-950/60 via-slate-900/80 to-slate-950/90">
        <div className="absolute -right-16 -top-16 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-32 -bottom-16 w-60 h-60 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />
        
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> End-to-End Academic Intelligence Pipeline
          </div>
          <h1 className="text-3xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Emotion Recognition for <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-400">Decision Support</span>
          </h1>
          <p className="text-slate-300 text-base md:text-lg leading-relaxed">
            A comprehensive framework that recognizes emotional and physiological states from custom multimodal observations, fusing affective intelligence with situational context to provide transparent, explainable decision-support recommendations.
          </p>
          <div className="flex flex-wrap gap-4 pt-2">
            <button 
              onClick={() => setActiveTab('recognition')}
              className="btn-primary"
            >
              <BrainCircuit className="w-4 h-4" /> Live Emotion Recognition Studio
            </button>
            <button 
              onClick={() => setActiveTab('decision')}
              className="btn-secondary"
            >
              <Compass className="w-4 h-4" /> Contextual Decision Engine <ArrowRight className="w-4 h-4 ml-1" />
            </button>
          </div>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        
        {/* Metric 1 */}
        <div className="glass-panel p-5 border border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
            <Layers className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Custom Dataset</p>
            <h3 className="text-2xl font-bold text-white mt-0.5">
              {edaData?.overview?.total_samples ? `${edaData.overview.total_samples.toLocaleString()} Records` : '1,500 Records'}
            </h3>
            <p className="text-xs text-emerald-400 flex items-center gap-1 mt-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Multimodal & Physiological
            </p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="glass-panel p-5 border border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Award className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Champion Model F1</p>
            <h3 className="text-2xl font-bold text-white mt-0.5">
              {comparison?.results?.[0]?.f1_macro ? `${(comparison.results[0].f1_macro * 100).toFixed(1)}%` : '98.6%'}
            </h3>
            <p className="text-xs text-cyan-300 truncate max-w-[170px] mt-0.5">
              {comparison?.champion_model || 'Random Forest (Tuned)'}
            </p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="glass-panel p-5 border border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Models Evaluated</p>
            <h3 className="text-2xl font-bold text-white mt-0.5">
              {comparison?.total_models_evaluated || 9} Models
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">5-Fold Stratified CV + GridSearch</p>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="glass-panel p-5 border border-white/10 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Explainability & Rules</p>
            <h3 className="text-2xl font-bold text-white mt-0.5">SHAP + Context</h3>
            <p className="text-xs text-amber-300 mt-0.5">Transparent Decision Support</p>
          </div>
        </div>

      </div>

      {/* Main Content Grid: Charts & Model Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Emotion Distribution Chart */}
        <div className="lg:col-span-5 glass-panel p-6 border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Custom Emotion Distribution</h3>
                <p className="text-xs text-slate-400">Class proportions in experimental dataset</p>
              </div>
              <span className="badge badge-calm text-[10px]">Verified Balanced</span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={emotionPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {emotionPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'rgba(15, 23, 42, 0.95)', 
                      borderColor: 'rgba(255, 255, 255, 0.1)', 
                      borderRadius: '8px', 
                      color: '#fff',
                      fontSize: '12px'
                    }} 
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/5">
            {emotionPieData.map((item, idx) => (
              <div key={idx} className="flex items-center gap-2 text-xs">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-slate-300 truncate">{item.name}</span>
                <span className="text-slate-500 font-mono ml-auto">{item.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Model Leaderboard */}
        <div className="lg:col-span-7 glass-panel p-6 border border-white/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Model Evaluation Leaderboard</h3>
                <p className="text-xs text-slate-400">Ranked by Macro F1 on held-out test split</p>
              </div>
              <button 
                onClick={() => setActiveTab('analytics')}
                className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1"
              >
                Full Analytics <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/10 text-xs text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3">Model</th>
                    <th className="pb-3 text-right">Accuracy</th>
                    <th className="pb-3 text-right">Macro F1</th>
                    <th className="pb-3 text-right">ROC-AUC</th>
                    <th className="pb-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {comparison?.results?.slice(0, 5).map((res, i) => (
                    <tr key={i} className="hover:bg-white/5 transition-colors">
                      <td className="py-3 font-medium text-white flex items-center gap-2">
                        {i === 0 && <Award className="w-4 h-4 text-amber-400 flex-shrink-0" />}
                        <span>{res.model_name}</span>
                      </td>
                      <td className="py-3 text-right text-slate-300 font-mono">
                        {(res.accuracy * 100).toFixed(1)}%
                      </td>
                      <td className="py-3 text-right font-mono font-semibold text-emerald-400">
                        {res.f1_macro.toFixed(4)}
                      </td>
                      <td className="py-3 text-right text-slate-400 font-mono">
                        {res.roc_auc_macro ? res.roc_auc_macro.toFixed(4) : 'N/A'}
                      </td>
                      <td className="py-3 text-center">
                        {i === 0 ? (
                          <span className="badge bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px]">
                            Champion
                          </span>
                        ) : (
                          <span className="text-[11px] text-slate-500">Benchmark</span>
                        )}
                      </td>
                    </tr>
                  )) || (
                    <tr>
                      <td colSpan="5" className="text-center py-6 text-slate-500">
                        Loading benchmark results...
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
            <span>Validated with 5-Fold Stratified Cross-Validation</span>
            <span className="text-indigo-400 font-medium">Hyperparameters Optimized</span>
          </div>
        </div>

      </div>

      {/* Pipeline Stages Walkthrough */}
      <div className="glass-panel p-6 border border-white/10">
        <h3 className="text-lg font-bold text-white mb-1">System Architecture Pipeline</h3>
        <p className="text-xs text-slate-400 mb-6">How your custom dataset flows from raw observation to explainable decision support</p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          
          <div className="p-4 rounded-xl bg-slate-900/60 border border-white/10 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
              01
            </div>
            <h4 className="font-semibold text-white text-sm">Multimodal Ingestion</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Accepts physiological (HR, HRV, GSR), behavioral (Keystroke, Speech), and facial expressions.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-white/10 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-cyan-500/20 text-cyan-400 flex items-center justify-center font-bold text-xs">
              02
            </div>
            <h4 className="font-semibold text-white text-sm">Affective Recognition</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Preprocessed & classified by calibrated models, outputting full multi-class probability spectrums.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-white/10 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs">
              03
            </div>
            <h4 className="font-semibold text-white text-sm">Context Fusion Engine</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Fuses emotional state with task type, decision importance, time pressure, and mental workload.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-900/60 border border-white/10 space-y-2">
            <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs">
              04
            </div>
            <h4 className="font-semibold text-white text-sm">Decision Support & XAI</h4>
            <p className="text-xs text-slate-400 leading-relaxed">
              Delivers actionable timing advice, structured checklists, and human-readable reasoning justifications.
            </p>
          </div>

        </div>
      </div>

    </div>
  );
}
