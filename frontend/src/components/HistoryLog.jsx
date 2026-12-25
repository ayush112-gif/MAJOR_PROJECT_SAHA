import React, { useState, useEffect } from 'react';
import { apiUrl } from '../config/api';
import { 
  History, 
  Search, 
  BrainCircuit, 
  Compass, 
  Clock, 
  ShieldAlert, 
  Sparkles,
  RefreshCw,
  Eye
} from 'lucide-react';

export default function HistoryLog() {
  const [activeSubTab, setActiveSubTab] = useState('decisions'); // 'decisions' | 'predictions'
  const [decisions, setDecisions] = useState([]);
  const [predictions, setPredictions] = useState([]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const [decRes, predRes] = await Promise.all([
        fetch(apiUrl('/api/analytics/decisions')).then(r => r.json()),
        fetch(apiUrl('/api/analytics/predictions')).then(r => r.json())
      ]);

      if (decRes.status === 'success') setDecisions(decRes.data);
      if (predRes.status === 'success') setPredictions(predRes.data);
    } catch (err) {
      console.error("History fetch error:", err);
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

  const filteredDecisions = decisions.filter(d => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return d.detected_emotion.toLowerCase().includes(q) ||
           d.task_type.toLowerCase().includes(q) ||
           d.primary_recommendation.toLowerCase().includes(q);
  });

  const filteredPredictions = predictions.filter(p => {
    if (!searchTerm) return true;
    const q = searchTerm.toLowerCase();
    return p.predicted_emotion.toLowerCase().includes(q) ||
           p.model_name.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <History className="w-8 h-8 text-indigo-400" />
            Decision Support & Prediction Audit Trail
          </h2>
          <p className="text-sm text-slate-400">
            Persistent audit history of affective predictions, situational contexts, and decision recommendations.
          </p>
        </div>

        <button
          onClick={fetchHistory}
          className="btn-secondary text-xs font-semibold py-2.5 px-4"
        >
          <RefreshCw className={`w-4 h-4 text-indigo-400 ${loading ? 'animate-spin' : ''}`} />
          Refresh Log
        </button>
      </div>

      {/* Subtabs & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        
        <div className="flex items-center gap-2 bg-slate-900/80 p-1.5 rounded-xl border border-white/10 w-fit">
          <button
            onClick={() => { setActiveSubTab('decisions'); setSelectedItem(null); }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              activeSubTab === 'decisions' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" /> Decision Support Sessions ({decisions.length})
          </button>
          <button
            onClick={() => { setActiveSubTab('predictions'); setSelectedItem(null); }}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-all ${
              activeSubTab === 'predictions' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <BrainCircuit className="w-4 h-4" /> Emotion Inference Logs ({predictions.length})
          </button>
        </div>

        <div className="relative max-w-xs w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Filter by emotion, task, or model..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="glass-input pl-9 text-xs py-2"
          />
        </div>

      </div>

      {/* Main Grid: History Table & Detail Modal / Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Table List */}
        <div className={`${selectedItem ? 'lg:col-span-7' : 'lg:col-span-12'} glass-panel p-6 border border-white/10 space-y-4`}>
          
          {activeSubTab === 'decisions' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3 pr-4">Timestamp</th>
                    <th className="pb-3 pr-4">Detected Emotion</th>
                    <th className="pb-3 pr-4">Task Domain</th>
                    <th className="pb-3 pr-4">Risk Level</th>
                    <th className="pb-3 pr-4">Timing Action</th>
                    <th className="pb-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredDecisions.length > 0 ? (
                    filteredDecisions.map((d) => (
                      <tr 
                        key={d.id} 
                        onClick={() => setSelectedItem(d)}
                        className={`hover:bg-white/5 cursor-pointer transition-colors ${
                          selectedItem?.id === d.id ? 'bg-indigo-600/15' : ''
                        }`}
                      >
                        <td className="py-3 pr-4 text-slate-400">{d.timestamp.substring(11, 19)}</td>
                        <td className="py-3 pr-4 font-bold text-white">
                          <span 
                            className="px-2 py-0.5 rounded font-sans"
                            style={{ 
                              backgroundColor: `${EMOTION_COLORS[d.detected_emotion] || '#6366f1'}22`,
                              color: EMOTION_COLORS[d.detected_emotion] || '#6366f1'
                            }}
                          >
                            {d.detected_emotion.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-300 font-sans">{d.task_type}</td>
                        <td className="py-3 pr-4">
                          <span className={`badge text-[10px] ${
                            d.cognitive_risk_level === 'High' ? 'badge-stress' :
                            d.cognitive_risk_level === 'Medium' ? 'badge-fatigue' : 'badge-calm'
                          }`}>
                            {d.cognitive_risk_level} ({d.cognitive_risk_score})
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-slate-300 font-sans truncate max-w-[160px]" title={d.decision_timing_action}>
                          {d.decision_timing_action}
                        </td>
                        <td className="py-3 text-center">
                          <button className="text-indigo-400 hover:text-white p-1">
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="text-center py-8 text-slate-500 font-sans">
                        No decision logs recorded yet. Run a session in Decision Support!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400 uppercase tracking-wider font-semibold">
                    <th className="pb-3 pr-4">Timestamp</th>
                    <th className="pb-3 pr-4">Model Used</th>
                    <th className="pb-3 pr-4">Predicted Emotion</th>
                    <th className="pb-3 pr-4">Confidence</th>
                    <th className="pb-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredPredictions.length > 0 ? (
                    filteredPredictions.map((p) => (
                      <tr 
                        key={p.id} 
                        onClick={() => setSelectedItem(p)}
                        className={`hover:bg-white/5 cursor-pointer transition-colors ${
                          selectedItem?.id === p.id ? 'bg-indigo-600/15' : ''
                        }`}
                      >
                        <td className="py-3 pr-4 text-slate-400">{p.timestamp.substring(11, 19)}</td>
                        <td className="py-3 pr-4 text-slate-300 font-sans">{p.model_name}</td>
                        <td className="py-3 pr-4 font-bold text-white">
                          <span 
                            className="px-2 py-0.5 rounded font-sans"
                            style={{ 
                              backgroundColor: `${EMOTION_COLORS[p.predicted_emotion] || '#6366f1'}22`,
                              color: EMOTION_COLORS[p.predicted_emotion] || '#6366f1'
                            }}
                          >
                            {p.predicted_emotion.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 pr-4 text-emerald-400 font-bold">
                          {(p.confidence * 100).toFixed(1)}%
                        </td>
                        <td className="py-3 text-center">
                          <button className="text-indigo-400 hover:text-white p-1">
                            <Eye className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="5" className="text-center py-8 text-slate-500 font-sans">
                        No prediction logs recorded yet. Run inference in Emotion Studio!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

        </div>

        {/* Selected Item Detail Panel */}
        {selectedItem && (
          <div className="lg:col-span-5 glass-panel p-6 border border-white/10 space-y-5 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-white/10">
              <h4 className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" /> Session Inspection #{selectedItem.id}
              </h4>
              <button
                onClick={() => setSelectedItem(null)}
                className="text-xs text-slate-400 hover:text-white"
              >
                Close
              </button>
            </div>

            {activeSubTab === 'decisions' ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 space-y-1">
                  <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider">
                    Recommended Timing Action
                  </span>
                  <p className="text-sm font-bold text-white">{selectedItem.decision_timing_action}</p>
                </div>

                <div className="space-y-1">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Advice</span>
                  <p className="text-xs text-slate-200 bg-slate-900/80 p-3 rounded-lg border border-white/5 leading-relaxed">
                    {selectedItem.primary_recommendation}
                  </p>
                </div>

                {selectedItem.action_checklist?.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Checklist</span>
                    <ul className="space-y-1 text-xs text-slate-300">
                      {selectedItem.action_checklist.map((step, i) => (
                        <li key={i} className="flex items-start gap-2 bg-white/5 p-2 rounded">
                          <span className="text-emerald-400">•</span> {step}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Explainable AI Narrative</span>
                  <p className="text-xs text-slate-200 leading-relaxed font-sans">
                    {selectedItem.xai_narrative || "Standard feature attribution logged."}
                  </p>
                </div>

                <div className="space-y-2">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Input Feature Vector</span>
                  <div className="max-h-48 overflow-y-auto divide-y divide-white/5 font-mono text-[11px]">
                    {Object.entries(selectedItem.input_features || {}).map(([k, v], i) => (
                      <div key={i} className="py-1.5 flex justify-between">
                        <span className="text-slate-400">{k}:</span>
                        <span className="text-slate-200 font-bold">{String(v)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

      </div>

    </div>
  );
}
