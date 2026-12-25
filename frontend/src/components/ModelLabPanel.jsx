import React, { useState, useEffect, useRef } from 'react';
import { apiUrl } from '../config/api';
import { handleMorphTilt, resetMorphTilt, useScrollProgress, useScrollReveal } from '../hooks/useMotion';
import { Award, Layers, Cpu, BarChart3, CheckCircle2 } from 'lucide-react';

export default function ModelLabPanel() {
  const [comparison, setComparison] = useState(null);
  const [importance, setImportance] = useState([]);
  const [selectedModel, setSelectedModel] = useState(null);
  const [loading, setLoading] = useState(true);
  const [normView, setNormView] = useState(false);
  const scrollRef = useRef(null);
  const scrollPct = useScrollProgress(scrollRef, loading ? 'l' : 'r');
  useScrollReveal(scrollRef, !loading);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(apiUrl('/api/models/comparison')).then((r) => r.json()),
      fetch(apiUrl('/api/models/importance')).then((r) => r.json())
    ])
      .then(([compRes, impRes]) => {
        if (!active) return;
        if (compRes?.status === 'success' && compRes.data) {
          setComparison(compRes.data);
          const list = compRes.data.results || [];
          const champ = list.find((m) => m.model_name === compRes.data.champion_model) || list[0];
          setSelectedModel(champ || null);
        }
        if (impRes?.status === 'success' && Array.isArray(impRes.data)) {
          setImportance(impRes.data);
        }
      })
      .catch(() => {})
      .finally(() => active && setLoading(false));
    return () => { active = false; };
  }, []);

  if (loading) {
    return (
      <div className="p-8 max-w-6xl mx-auto space-y-4">
        <div className="h-8 w-64 rounded bg-[#1E1F20] animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-xl bg-[#1E1F20] border border-[#2C2E30] animate-pulse" />)}
        </div>
        <div className="h-72 rounded-xl bg-[#1E1F20] border border-[#2C2E30] animate-pulse" />
      </div>
    );
  }

  const results = [...(comparison?.results || [])].sort((a, b) => (b.f1_macro || 0) - (a.f1_macro || 0));
  const champion = results[0];
  const cm = selectedModel?.confusion_matrix;
  const labels = cm?.labels || [];
  const matrix = normView ? cm?.normalized : cm?.counts;
  const shortLabel = (l) => (l || '').split('_')[0];

  return (
    <div ref={scrollRef} className="relative h-full overflow-y-auto px-5 sm:px-8 py-6 scroll-smooth">
      <div className="sticky top-0 -mx-5 sm:-mx-8 -mt-6 mb-5 h-[2px] z-30 pointer-events-none bg-transparent">
        <div className="scroll-progress-line h-full" style={{ width: `${scrollPct}%` }} />
      </div>
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#2C2E30] pb-4">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#A8C7FA] flex items-center gap-1.5">
              <Layers className="w-3 h-3" />
              Model Evaluation Lab · Live Artifact Readout
            </div>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#E3E3E3] tracking-tight mt-1">
              Multimodal Emotion Benchmarks & Explainability
            </h2>
            <p className="text-xs text-[#C4C7C5] mt-1">
              5-Fold Stratified Cross-Validation across {results.length} trained configurations on held-out test split (n=300).
            </p>
          </div>
          {champion && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1E1F20] border border-[#A8C7FA]/35 text-xs font-mono">
              <Award className="w-3.5 h-3.5 text-[#A8C7FA]" />
              <span className="text-[#C4C7C5]">Champion:</span>
              <span className="text-[#E3E3E3] font-semibold">{champion.model_name}</span>
            </div>
          )}
        </div>

        {/* KPI Strip */}
        {champion && (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Test Accuracy', value: `${(champion.accuracy * 100).toFixed(2)}%`, sub: '296 / 300 correct', accent: '#9B72CB' },
              { label: 'Macro F1-Score', value: champion.f1_macro.toFixed(4), sub: `Weighted ${champion.f1_weighted.toFixed(4)}`, accent: '#A8C7FA' },
              { label: '5-Fold CV Mean', value: champion.cv_f1_macro_mean ? champion.cv_f1_macro_mean.toFixed(4) : 'N/A', sub: 'Stratified CV (f1_macro)', accent: '#10B981' },
              { label: 'ROC-AUC (OvR)', value: champion.roc_auc_macro ? champion.roc_auc_macro.toFixed(4) : 'N/A', sub: `${results.length} models compared`, accent: '#6E9ECF' }
            ].map((kpi, i) => (
              <div
                key={i}
                onMouseMove={(e) => handleMorphTilt(e, 7)}
                onMouseLeave={resetMorphTilt}
                className="morph-card scroll-reveal rounded-2xl p-4 space-y-1 cursor-default"
                style={{ transitionDelay: `${i * 75}ms` }}
              >
                <div className="flex items-center justify-between relative z-10">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#8E918F]">{kpi.label}</span>
                  <span className="w-2 h-2 rounded-full shadow-lg" style={{ backgroundColor: kpi.accent, boxShadow: `0 0 12px ${kpi.accent}` }} />
                </div>
                <div className="text-2xl font-semibold font-mono-num text-[#E3E3E3] relative z-10">{kpi.value}</div>
                <div className="text-[11px] font-mono text-[#8E918F] relative z-10">{kpi.sub}</div>
              </div>
            ))}
          </div>
        )}

        {/* Leaderboard Table */}
        <div className="morph-panel scroll-reveal rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-[#2C2E30] flex items-center justify-between">
            <span className="text-xs font-mono uppercase tracking-wider text-[#E3E3E3] flex items-center gap-2">
              <Cpu className="w-3.5 h-3.5 text-[#A8C7FA]" />
              Comparative Leaderboard (click any row to inspect matrix)
            </span>
            <span className="text-[10px] font-mono text-[#8E918F]">data/processed/model_comparison.json</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#2C2E30] text-[10px] font-mono uppercase tracking-wider text-[#8E918F] bg-[#18191A]">
                  <th className="py-2.5 px-4">Rank</th>
                  <th className="py-2.5 px-4">Model Architecture</th>
                  <th className="py-2.5 px-4 text-right">Accuracy</th>
                  <th className="py-2.5 px-4 text-right">Macro F1</th>
                  <th className="py-2.5 px-4 text-right">Precision</th>
                  <th className="py-2.5 px-4 text-right">Recall</th>
                  <th className="py-2.5 px-4 text-right">ROC-AUC</th>
                  <th className="py-2.5 px-4 text-right">CV Mean</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#282A2C] text-xs font-mono-num">
                {results.map((m, idx) => {
                  const isSel = selectedModel?.model_name === m.model_name;
                  return (
                    <tr
                      key={m.model_name}
                      onClick={() => setSelectedModel(m)}
                      className={`glass-row cursor-pointer ${
                        isSel ? 'bg-[#A8C7FA]/10 text-[#E3E3E3] shadow-[inset_2px_0_0_0_#A8C7FA]' : 'text-[#C4C7C5]'
                      }`}
                    >
                      <td className="py-2.5 px-4 text-[#8E918F]">#{idx + 1}</td>
                      <td className="py-2.5 px-4 font-sans font-medium text-[#E3E3E3] flex items-center gap-2">
                        {m.model_name}
                        {idx === 0 && (
                          <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#A8C7FA]/15 border border-[#A8C7FA]/35 text-[#A8C7FA]">
                            Champion
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right text-[#E3E3E3]">{(m.accuracy * 100).toFixed(2)}%</td>
                      <td className="py-2.5 px-4 text-right text-[#9B72CB] font-semibold">{m.f1_macro.toFixed(4)}</td>
                      <td className="py-2.5 px-4 text-right">{m.precision_macro.toFixed(4)}</td>
                      <td className="py-2.5 px-4 text-right">{m.recall_macro.toFixed(4)}</td>
                      <td className="py-2.5 px-4 text-right">{m.roc_auc_macro ? m.roc_auc_macro.toFixed(4) : '—'}</td>
                      <td className="py-2.5 px-4 text-right">{m.cv_f1_macro_mean ? m.cv_f1_macro_mean.toFixed(4) : '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Bottom 2-col: Confusion Matrix Heatmap + Global Feature Importance */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Confusion Matrix */}
          <div className="morph-panel scroll-reveal rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-mono uppercase tracking-wider text-[#E3E3E3]">
                  Confusion Matrix · {selectedModel?.model_name}
                </h3>
                <p className="text-[11px] text-[#8E918F]">Rows = True · Columns = Predicted</p>
              </div>
              <div className="flex rounded-md border border-[#333537] bg-[#18191A] p-0.5 text-[10px] font-mono">
                <button
                  onClick={() => setNormView(false)}
                  className={`px-2 py-0.5 rounded ${!normView ? 'bg-[#282A2C] text-[#E3E3E3]' : 'text-[#8E918F]'}`}
                >
                  Counts
                </button>
                <button
                  onClick={() => setNormView(true)}
                  className={`px-2 py-0.5 rounded ${normView ? 'bg-[#282A2C] text-[#E3E3E3]' : 'text-[#8E918F]'}`}
                >
                  Norm %
                </button>
              </div>
            </div>

            {matrix && labels.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full border-separate border-spacing-1 text-[10px] font-mono-num">
                  <thead>
                    <tr>
                      <th />
                      {labels.map((l) => (
                        <th key={l} className="text-[#8E918F] font-normal pb-1 text-center">{shortLabel(l)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {matrix.map((row, rIdx) => (
                      <tr key={labels[rIdx]}>
                        <td className="text-[#C4C7C5] pr-2 text-right whitespace-nowrap">{shortLabel(labels[rIdx])}</td>
                        {row.map((val, cIdx) => {
                          const isDiag = rIdx === cIdx;
                          const intensity = normView ? val : Math.min(1, val / 76);
                          const bg = isDiag
                            ? `rgba(45, 212, 191, ${0.14 + intensity * 0.55})`
                            : val > 0
                            ? `rgba(240, 93, 94, ${0.22 + Math.min(0.55, val * 0.12)})`
                            : '#171A21';
                          return (
                            <td
                              key={cIdx}
                              className="matrix-cell h-9 rounded-md text-center font-semibold border border-white/[0.06] cursor-default"
                              style={{ backgroundColor: bg, color: val > 0 ? '#E3E3E3' : '#404652' }}
                            >
                              {normView ? `${Math.round(val * 100)}%` : val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedModel?.best_params && (
              <div className="pt-2 border-t border-[#2C2E30] flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                <CheckCircle2 className="w-3 h-3 text-[#9B72CB]" />
                <span className="text-[#8E918F]">Best Params:</span>
                {Object.entries(selectedModel.best_params).map(([k, v]) => (
                  <span key={k} className="px-1.5 py-0.5 rounded bg-[#282A2C] border border-[#333537] text-[#E3E3E3]">
                    {k}={String(v)}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Global Feature Importance */}
          <div className="morph-panel scroll-reveal rounded-2xl p-4 space-y-3" style={{ transitionDelay: '100ms' }}>
            <div>
              <h3 className="text-xs font-mono uppercase tracking-wider text-[#E3E3E3] flex items-center gap-2">
                <BarChart3 className="w-3.5 h-3.5 text-[#9B72CB]" />
                Global Feature Importance (Top 12)
              </h3>
              <p className="text-[11px] text-[#8E918F]">Normalized Gini split importance from Random Forest (Tuned)</p>
            </div>
            <div className="space-y-2">
              {importance.slice(0, 12).map((item, idx) => {
                const maxPct = importance[0]?.importance_percentage || 16;
                const widthPct = Math.max(3, (item.importance_percentage / maxPct) * 100);
                return (
                  <div key={item.feature} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#C4C7C5] truncate">
                        <span className="text-[#8E918F] mr-2">{String(idx + 1).padStart(2, '0')}</span>
                        {item.feature}
                      </span>
                      <span className="font-mono-num text-[#A8C7FA] flex-shrink-0 ml-2">
                        {item.importance_percentage.toFixed(2)}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#282A2C] overflow-hidden">
                      <div
                        className="bar-grow h-full rounded-full"
                        style={{
                          width: `${widthPct}%`,
                          background: idx < 3
                            ? 'linear-gradient(90deg, #4285F4, #C2E7FF)'
                            : 'linear-gradient(90deg, #7E57C2, #9B72CB)',
                          boxShadow: idx < 3 ? '0 0 10px rgba(168,199,250,0.4)' : '0 0 8px rgba(155,114,203,0.3)'
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

