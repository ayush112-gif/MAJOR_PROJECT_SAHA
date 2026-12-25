import React from 'react';
import { Sparkles, Brain, Bot, Activity, Cpu, ShieldCheck } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab }) {
  return (
    <header className="sticky top-3 z-50 px-4 max-w-6xl mx-auto w-full transition-all">
      <div className="spatial-dock px-5 py-2.5 flex items-center justify-between gap-3 border border-white/10 shadow-2xl">
        
        {/* Brand & Spatial Emblem */}
        <div 
          className="flex items-center gap-3 cursor-pointer group" 
          onClick={() => setActiveTab('assistant')}
        >
          <div className="relative">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-[#6366F1] via-[#A855F7] to-[#38BDF8] p-0.5 shadow-lg shadow-indigo-500/25 group-hover:scale-105 transition-all duration-300">
              <div className="w-full h-full bg-[#07080d] rounded-[14px] flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <Sparkles className="w-4 h-4 text-indigo-400 group-hover:rotate-12 transition-transform duration-300" />
              </div>
            </div>
            <span className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-indigo-500 border border-[#07080d]" />
            </span>
          </div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm text-white tracking-tight group-hover:text-indigo-300 transition-colors">
                NEURODECIDE
              </span>
              <span className="px-1.5 py-0.2 text-[9px] font-mono font-bold rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                SPATIAL 3D
              </span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono tracking-wider -mt-0.5">
              Affective Intelligence Matrix
            </span>
          </div>
        </div>

        {/* Floating Capsule Tab Switcher */}
        <nav className="flex items-center gap-1 bg-white/[0.04] p-1 rounded-full border border-white/[0.08]">
          <button
            onClick={() => setActiveTab('assistant')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${
              activeTab === 'assistant'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/30 scale-[1.02]'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Bot</span>
          </button>

          <button
            onClick={() => setActiveTab('architecture')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${
              activeTab === 'architecture'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/30 scale-[1.02]'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Neural Lab</span>
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-300 ${
              activeTab === 'analytics'
                ? 'bg-gradient-to-r from-indigo-500 to-purple-600 text-white shadow-md shadow-indigo-500/30 scale-[1.02]'
                : 'text-slate-400 hover:text-white hover:bg-white/[0.05]'
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Analytics</span>
          </button>
        </nav>

        {/* Telemetry Status Chip */}
        <div className="hidden sm:flex items-center gap-2 text-[11px] font-mono">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/[0.03] border border-white/[0.08] text-slate-300">
            <Cpu className="w-3 h-3 text-cyan-400" />
            <span><strong className="text-indigo-300">3.8ms</strong> Latency</span>
          </div>
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300">
            <ShieldCheck className="w-3 h-3" />
            <span>15 Affect States</span>
          </div>
        </div>

      </div>
    </header>
  );
}
