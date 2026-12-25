import React, { useState, useEffect } from 'react';
import { apiUrl } from '../config/api';
import { 
  Database, 
  UploadCloud, 
  CheckCircle2, 
  AlertTriangle, 
  Search, 
  FileSpreadsheet,
  Activity,
  Layers,
  Sparkles,
  Info
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell, 
  CartesianGrid 
} from 'recharts';

export default function DatasetViewer() {
  const [edaData, setEdaData] = useState(null);
  const [selectedFeature, setSelectedFeature] = useState('heart_rate_bpm');
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadMessage, setUploadMessage] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchEDA();
  }, []);

  const fetchEDA = async () => {
    try {
      setLoading(true);
      const res = await fetch(apiUrl('/api/dataset/eda'));
      const data = await res.json();
      if (data.status === 'success') {
        setEdaData(data.data);
        if (data.data?.histograms) {
          const keys = Object.keys(data.data.histograms);
          if (keys.length > 0) setSelectedFeature(keys[0]);
        }
      }
    } catch (err) {
      console.error("EDA fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      setUploadMessage({ type: 'info', text: `Uploading and profiling ${file.name}...` });
      const res = await fetch(apiUrl('/api/dataset/upload'), {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.status === 'success') {
        setUploadMessage({ type: 'success', text: `Successfully loaded ${file.name} (${data.profile?.dataset_overview?.total_samples} rows)!` });
        fetchEDA();
      } else {
        setUploadMessage({ type: 'error', text: data.detail || 'Upload failed' });
      }
    } catch (err) {
      setUploadMessage({ type: 'error', text: `Error: ${err.message}` });
    }
  };

  const overview = edaData?.overview || {};
  const stats = edaData?.numeric_statistics || {};
  const sampleRows = edaData?.sample_rows || [];
  const currentHistData = edaData?.histograms?.[selectedFeature] || [];

  const filteredSamples = sampleRows.filter(row => {
    if (!searchTerm) return true;
    return Object.values(row).some(v => 
      String(v).toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      
      {/* Header & Upload */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold text-white tracking-tight flex items-center gap-3">
            <Database className="w-8 h-8 text-cyan-400" />
            Custom Dataset & EDA Studio
          </h2>
          <p className="text-sm text-slate-400">
            Exploratory Data Analysis, biometric distributions, statistical profiling, and custom data ingestion.
          </p>
        </div>

        <div>
          <label className="btn-primary cursor-pointer text-xs font-semibold py-2.5 px-4">
            <UploadCloud className="w-4 h-4" /> Upload Custom Dataset (CSV/Excel/JSON)
            <input 
              type="file" 
              accept=".csv,.xlsx,.xls,.json" 
              onChange={handleFileUpload} 
              className="hidden" 
            />
          </label>
        </div>
      </div>

      {uploadMessage && (
        <div className={`p-3.5 rounded-xl border text-xs font-medium flex items-center gap-2 ${
          uploadMessage.type === 'success' 
            ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-200' 
            : uploadMessage.type === 'error'
            ? 'bg-rose-500/15 border-rose-500/30 text-rose-200'
            : 'bg-indigo-500/15 border-indigo-500/30 text-indigo-200'
        }`}>
          <Info className="w-4 h-4" />
          {uploadMessage.text}
        </div>
      )}

      {/* Dataset Health Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        <div className="glass-panel p-4 border border-white/10">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Records</p>
          <h4 className="text-2xl font-bold text-white mt-1 font-mono">
            {overview.total_samples?.toLocaleString() || 0}
          </h4>
          <span className="text-[11px] text-slate-400">Observations logged</span>
        </div>

        <div className="glass-panel p-4 border border-white/10">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Features</p>
          <h4 className="text-2xl font-bold text-cyan-400 mt-1 font-mono">
            {overview.total_features || 0}
          </h4>
          <span className="text-[11px] text-slate-400">{overview.numeric_feature_count} Numeric | {overview.categorical_feature_count} Cat</span>
        </div>

        <div className="glass-panel p-4 border border-white/10">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Missing Values</p>
          <h4 className="text-2xl font-bold text-emerald-400 mt-1 font-mono">
            {overview.total_missing_values || 0}
          </h4>
          <span className="text-[11px] text-emerald-400 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> 0.0% Missing Rate
          </span>
        </div>

        <div className="glass-panel p-4 border border-white/10">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Duplicate Rows</p>
          <h4 className="text-2xl font-bold text-white mt-1 font-mono">
            {overview.duplicate_rows || 0}
          </h4>
          <span className="text-[11px] text-slate-400">{overview.duplicate_percentage || 0}% Duplication</span>
        </div>

        <div className="glass-panel p-4 border border-white/10">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Class Balance</p>
          <h4 className="text-sm font-bold text-indigo-300 mt-1.5 truncate">
            {overview.class_balance_status || 'Balanced'}
          </h4>
          <span className="text-[11px] text-slate-400">6 Emotion Classes</span>
        </div>

      </div>

      {/* Feature Distribution Histogram & Stats Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Feature Distribution Histogram */}
        <div className="lg:col-span-6 glass-panel p-6 border border-white/10 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
            <div>
              <h3 className="text-base font-bold text-white">Biometric & Feature Histogram</h3>
              <p className="text-xs text-slate-400">Frequency distribution across samples</p>
            </div>
            
            <select
              value={selectedFeature}
              onChange={(e) => setSelectedFeature(e.target.value)}
              className="glass-input max-w-[200px] text-xs py-1.5"
            >
              {Object.keys(edaData?.histograms || {}).map((fName) => (
                <option key={fName} value={fName}>{fName}</option>
              ))}
            </select>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={currentHistData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="bin" stroke="#94a3b8" tick={{ fontSize: 10 }} angle={-15} textAnchor="end" />
                <YAxis stroke="#94a3b8" tick={{ fontSize: 10 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    borderColor: 'rgba(255, 255, 255, 0.1)',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px'
                  }}
                />
                <Bar dataKey="count" name="Frequency" fill="#06b6d4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Numeric Feature Statistics Table */}
        <div className="lg:col-span-6 glass-panel p-6 border border-white/10 space-y-4">
          <div className="pb-3 border-b border-white/10">
            <h3 className="text-base font-bold text-white">Feature Statistical Profiles</h3>
            <p className="text-xs text-slate-400">Mean, Standard Deviation, Quartiles, and Skewness</p>
          </div>

          <div className="overflow-y-auto max-h-64 divide-y divide-white/5 pr-1">
            {Object.entries(stats).map(([colName, stat], idx) => (
              <div key={idx} className="py-2.5 space-y-1">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <span className="text-slate-200 font-mono">{colName}</span>
                  <span className="text-cyan-400 font-mono">μ = {stat.mean} ± {stat.std}</span>
                </div>
                <div className="grid grid-cols-4 gap-2 text-[10px] text-slate-400 font-mono">
                  <div>Min: <span className="text-slate-300">{stat.min}</span></div>
                  <div>Med: <span className="text-slate-300">{stat.median}</span></div>
                  <div>Max: <span className="text-slate-300">{stat.max}</span></div>
                  <div>Skew: <span className="text-slate-300">{stat.skewness}</span></div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Live Sample Data Explorer Table */}
      <div className="glass-panel p-6 border border-white/10 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-3 border-b border-white/10">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-400" /> Live Dataset Sample Explorer
            </h3>
            <p className="text-xs text-slate-400">Showing first 15 recorded observations with search filter</p>
          </div>

          <div className="relative max-w-xs w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search values or emotions..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="glass-input pl-9 text-xs py-2"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead>
              <tr className="border-b border-white/10 text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                <th className="pb-3 pr-4">Participant</th>
                <th className="pb-3 pr-4">Target Emotion</th>
                <th className="pb-3 pr-4">Heart Rate</th>
                <th className="pb-3 pr-4">HRV SDNN</th>
                <th className="pb-3 pr-4">GSR (µS)</th>
                <th className="pb-3 pr-4">Facial Val</th>
                <th className="pb-3 pr-4">Typing WPM</th>
                <th className="pb-3 pr-4">Work (Hrs)</th>
                <th className="pb-3 pr-4">Task Domain</th>
                <th className="pb-3">Importance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredSamples.map((row, idx) => (
                <tr key={idx} className="hover:bg-white/5 transition-colors">
                  <td className="py-2.5 pr-4 text-slate-400">{row.participant_id}</td>
                  <td className="py-2.5 pr-4 font-bold text-white">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {row.target_emotion}
                    </span>
                  </td>
                  <td className="py-2.5 pr-4 text-slate-300">{row.heart_rate_bpm} BPM</td>
                  <td className="py-2.5 pr-4 text-slate-300">{row.hrv_sdnn_ms} ms</td>
                  <td className="py-2.5 pr-4 text-slate-300">{row.skin_conductance_microsiemens} µS</td>
                  <td className="py-2.5 pr-4 text-slate-300">{row.facial_valence_score}</td>
                  <td className="py-2.5 pr-4 text-slate-300">{row.typing_speed_wpm}</td>
                  <td className="py-2.5 pr-4 text-slate-300">{row.work_duration_hours}h</td>
                  <td className="py-2.5 pr-4 text-slate-400 font-sans">{row.task_type}</td>
                  <td className="py-2.5 text-slate-400 font-sans">{row.decision_importance}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}
