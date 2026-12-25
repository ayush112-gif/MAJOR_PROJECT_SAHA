import React, { useState } from 'react';
import { 
  Activity, 
  BrainCircuit, 
  Compass, 
  BarChart3, 
  Database, 
  History,
  Sparkles,
  Layers
} from 'lucide-react';

import Dashboard from './Dashboard';
import EmotionStudio from './EmotionStudio';
import DecisionSupportStudio from './DecisionSupportStudio';
import AnalyticsView from './AnalyticsView';
import DatasetViewer from './DatasetViewer';
import HistoryLog from './HistoryLog';

export default function ResearchDashboard() {
  const [subTab, setSubTab] = useState('overview');
  const [activeDecisionData, setActiveDecisionData] = useState(null);

  const subNavItems = [
    { id: 'overview', label: 'Overview', icon: Activity },
    { id: 'recognition', label: 'Emotion Models', icon: BrainCircuit },
    { id: 'decision', label: 'Decision Logic', icon: Compass },
    { id: 'analytics', label: 'Benchmarks & XAI', icon: BarChart3 },
    { id: 'dataset', label: 'Dataset & EDA', icon: Database },
    { id: 'history', label: 'Audit Log', icon: History }
  ];

  const handleSendToDecisionSupport = (data) => {
    setActiveDecisionData(data);
    setSubTab('decision');
  };

  return (
    <div className="space-y-6 pb-12 animate-message">
      
      {/* SaaS Secondary Navigation Bar */}
      <div className="glass-panel p-3 border border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-slate-900/80 backdrop-blur-xl shadow-xl">
        
        <div className="flex items-center gap-2.5 px-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/30 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
            <Layers className="w-3.5 h-3.5" />
          </div>
          <div>
            <span className="text-xs font-bold text-white uppercase tracking-wider block">
              Research & Evaluation Suite
            </span>
            <span className="text-[10px] text-slate-400">
              Multimodal physiological models & XAI analytics
            </span>
          </div>
        </div>

        {/* SubTab Pills */}
        <div className="flex flex-wrap items-center gap-1 bg-slate-950/70 p-1 rounded-xl border border-white/[0.06]">
          {subNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = subTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSubTab(item.id)}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

      </div>

      {/* Render SubTab Content */}
      <div className="w-full">
        {subTab === 'overview' && (
          <Dashboard 
            setActiveTab={(tab) => setSubTab(tab)} 
          />
        )}

        {subTab === 'recognition' && (
          <EmotionStudio 
            onSendToDecisionSupport={handleSendToDecisionSupport} 
          />
        )}

        {subTab === 'decision' && (
          <DecisionSupportStudio 
            initialEmotionData={activeDecisionData} 
          />
        )}

        {subTab === 'analytics' && (
          <AnalyticsView />
        )}

        {subTab === 'dataset' && (
          <DatasetViewer />
        )}

        {subTab === 'history' && (
          <HistoryLog />
        )}
      </div>

    </div>
  );
}
