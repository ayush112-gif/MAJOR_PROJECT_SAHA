import React, { useState, useEffect, useMemo, useRef } from 'react';
import { apiUrl } from '../config/api';
import { handleMorphTilt, resetMorphTilt, useScrollProgress, useScrollReveal } from '../hooks/useMotion';
import { Database, Search, BarChart2, Table2 } from 'lucide-react';

export default function DatasetLabPanel() {
  const [eda, setEda] = useState(null);
  const [selectedFeature, setSelectedFeature] = useState('heart_rate_bpm');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef(null);
  const scrollPct = useScrollProgress(scrollRef, loading ? 'l' : 'r');
  useScrollReveal(scrollRef, !loading);

  useEffect(() => {
    let active = true;
    fetch(apiUrl('/api/dataset/eda'))
      .then((r) => r.json())
      .then((res) => {
        if (!active) return;
        if (res?.status === 'success' && res.data) {
          setEda(res.data);
          const keys = Object.keys(res.data.histograms || {});
          if (keys.length > 0) setSelectedFeature(keys[0]);
        }
      })
      .catch(() => { })
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  const rows = eda?.sample_rows || [];
  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => Object.values(r).some((v) => String(v).toLowerCase().includes(q)));
  }, [rows, search]);

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto space-y-4">
        <div className="h-8 w-64 rounded bg-[#14171D] animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-xl bg-[#14171D] border border-[#212630] animate-pulse" />)}
        </div>
        <div className="h-72 rounded-xl bg-[#14171D] border border-[#212630] animate-pulse" />
      </div>
    );
  }

  const ov = eda?.overview || {};
  const histograms = eda?.histograms || {};
  const featKeys = Object.keys(histograms);
  const activeHist = histograms[selectedFeature] || [];
  const maxHistCount = Math.max(1, ...activeHist.map((b) => b.count));
  const activeStats = eda?.numeric_statistics?.[selectedFeature] || {};
  const emotionBars = eda?.emotion_bar_data || [];
  const totalSamples = ov.total_samples || 1500;
  const cols = ['participant_id', 'heart_rate_bpm', 'hrv_sdnn_ms', 'skin_conductance_microsiemens', 'facial_valence_score', 'typing_speed_wpm', 'work_duration_hours', 'target_emotion'];

  return (
    <div ref={scrollRef} className="relative h-full overflow-y-auto px-5 sm:px-8 py-6 scroll-smooth">
      <div className="sticky top-0 -mx-5 sm:-mx-8 -mt-6 mb-5 h-[2px] z-30 pointer-events-none bg-transparent">
        <div className="scroll-progress-line h-full" style={{ width: `${scrollPct}%` }} />
      </div>
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="border-b border-[#212630] pb-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#2DD4BF] flex items-center gap-1.5">
              <Database className="w-3 h-3" />
              Exploratory Data Analysis · Live Dataset Profiler
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#ECEEF2] tracking-tight mt-1">
              Custom Multimodal Dataset Inspector
            </h2>
            <p className="text-xs text-[#9299A6] mt-1">
              Physiological, facial, behavioral, acoustic, and contextual features (data/raw/custom_emotion_decision_dataset.csv).
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-md bg-[#14171D] border border-[#262B36] text-[10px] font-mono text-[#9299A6]">
            {ov.class_balance_status || 'Profiled'}
          </span>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Total Samples', value: ov.total_samples ?? 0, sub: `${ov.total_features ?? 0} total columns` },
            { label: 'Numeric Features', value: ov.numeric_feature_count ?? 0, sub: `${ov.categorical_feature_count ?? 0} categorical cols` },
            { label: 'Missing Values', value: ov.total_missing_values ?? 0, sub: 'Zero-null verified' },
            { label: 'Duplicate Rows', value: ov.duplicate_rows ?? 0, sub: `${ov.duplicate_percentage ?? 0}% ratio` }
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

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Interactive Feature Histogram */}
          <div className="morph-panel scroll-reveal rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono uppercase tracking-wider text-[#ECEEF2] flex items-center gap-2">
                <BarChart2 className="w-3.5 h-3.5 text-[#E5A93C]" />
                Distribution Histogram
              </span>
              <select
                value={selectedFeature}
                onChange={(e) => setSelectedFeature(e.target.value)}
                className="h-7 px-2 rounded-md bg-[#0F1115] border border-[#2A303C] text-[11px] font-mono text-[#ECEEF2] focus:outline-none"
              >
                {featKeys.map((k) => <option key={k} value={k}>{k}</option>)}
              </select>
            </div>

            <div className="h-44 flex items-end gap-1.5 pt-4 px-1">
              {activeHist.map((b, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                  <span className="text-[9px] font-mono-num text-[#9299A6] opacity-0 group-hover:opacity-100 transition-opacity">
                    {b.count}
                  </span>
                  <div
                    className="w-full rounded-t-md bg-gradient-to-t from-[#E5A93C]/50 to-[#F4C462] group-hover:to-[#FFFFFF] group-hover:scale-y-105 origin-bottom transition-all duration-200 shadow-[0_0_14px_rgba(229,169,60,0.2)]"
                    style={{ height: `${Math.max(4, (b.count / maxHistCount) * 85)}%` }}
                    title={`${b.bin}: ${b.count}`}
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-4 gap-2 pt-2 border-t border-[#212630] text-[10px] font-mono-num">
              <div><span className="text-[#5C6370] block">MEAN</span><span className="text-[#ECEEF2]">{activeStats.mean ?? '—'}</span></div>
              <div><span className="text-[#5C6370] block">STD</span><span className="text-[#ECEEF2]">{activeStats.std ?? '—'}</span></div>
              <div><span className="text-[#5C6370] block">MEDIAN</span><span className="text-[#ECEEF2]">{activeStats.median ?? '—'}</span></div>
              <div><span className="text-[#5C6370] block">RANGE</span><span className="text-[#ECEEF2]">{activeStats.min ?? '—'}–{activeStats.max ?? '—'}</span></div>
            </div>
          </div>

          {/* Class Distribution */}
          <div className="morph-panel scroll-reveal rounded-2xl p-4 space-y-3" style={{ transitionDelay: '100ms' }}>
            <span className="text-xs font-mono uppercase tracking-wider text-[#ECEEF2]">
              Target Emotion Class Balance (6 Classes)
            </span>
            <div className="space-y-2.5 pt-1">
              {emotionBars.map((item) => {
                const pct = ((item.count / totalSamples) * 100).toFixed(1);
                return (
                  <div key={item.emotion} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono-num">
                      <span className="text-[#D8DCE3]">{item.emotion}</span>
                      <span className="text-[#9299A6]">{item.count} ({pct}%)</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#1C2029] overflow-hidden">
                      <div
                        className="bar-grow h-full rounded-full bg-gradient-to-r from-[#0D9488] to-[#2DD4BF] shadow-[0_0_10px_rgba(45,212,191,0.3)]"
                        style={{ width: `${Math.max(4, parseFloat(pct) * 3)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sample Records Table */}
        <div className="morph-panel scroll-reveal rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#212630] flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-mono uppercase tracking-wider text-[#ECEEF2] flex items-center gap-2">
              <Table2 className="w-3.5 h-3.5 text-[#2DD4BF]" />
              Sample Records Preview ({filteredRows.length} rows)
            </span>
            <div className="relative">
              <Search className="w-3 h-3 text-[#5C6370] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter rows…"
                className="h-7 pl-7 pr-2 rounded-md bg-[#0F1115] border border-[#262B36] text-[11px] text-[#ECEEF2] placeholder-[#5C6370] focus:outline-none"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[11px] font-mono-num">
              <thead>
                <tr className="bg-[#0F1115] border-b border-[#212630] text-[10px] text-[#5C6370] uppercase">
                  {cols.map((c) => <th key={c} className="py-2 px-3 whitespace-nowrap">{c.replace(/_/g, ' ')}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1C2029]">
                {filteredRows.map((row, idx) => (
                  <tr key={idx} className="glass-row text-[#9299A6]">
                    {cols.map((c) => (
                      <td key={c} className={`py-2 px-3 whitespace-nowrap ${c === 'target_emotion' ? 'text-[#E5A93C] font-medium' : ''}`}>
                        {row[c]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

