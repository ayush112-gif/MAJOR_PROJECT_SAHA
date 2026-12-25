import React, { useState } from 'react';
import { Sparkles, Brain, Zap, Activity } from 'lucide-react';

export default function HolographicCore3D({
  currentTheme,
  emotionName = 'Calm_Focused',
  confidence = 95.0,
  isAnalyzing = false,
  hasDecisionReady = false,
  onOpenDecisionModal = null
}) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 30; // -15deg to +15deg
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -30;
    setMousePos({ x, y });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0 });
  };

  const coreColor = currentTheme?.color || '#8B5CF6';
  const glowColor = currentTheme?.glow || 'rgba(139, 92, 246, 0.5)';

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative flex flex-col items-center justify-center p-6 sm:p-8 rounded-[32px] glass-surface-3d border border-white/10 shadow-2xl overflow-hidden transition-all duration-500 group select-none max-w-sm w-full mx-auto"
      style={{ perspective: '1000px' }}
    >
      {/* Background Liquid Aura */}
      <div
        className="absolute w-60 h-60 rounded-full blur-[90px] opacity-35 pointer-events-none transition-all duration-1000"
        style={{
          backgroundColor: coreColor,
          transform: `translate(${mousePos.x * 1.5}px, ${-mousePos.y * 1.5}px)`
        }}
      />

      {/* Top Telemetry Header */}
      <div className="w-full flex items-center justify-between z-10 mb-2">
        <div className="flex items-center gap-2">
          <div
            className="w-2.5 h-2.5 rounded-full animate-ping"
            style={{ backgroundColor: coreColor }}
          />
          <span className="text-[11px] font-mono tracking-widest uppercase text-slate-400 font-bold">
            3D Affective Neural Core
          </span>
        </div>

        <div className="flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-[10px] font-mono text-slate-300">
          <Activity className="w-3 h-3 text-cyan-400" />
          <span>Active</span>
        </div>
      </div>

      {/* 3D CELESTIAL GYROSCOPE & CORE */}
      <div
        className="relative w-44 h-44 sm:w-52 sm:h-52 flex items-center justify-center transition-transform duration-200 ease-out my-3 cursor-pointer"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${mousePos.y}deg) rotateY(${mousePos.x}deg)`
        }}
      >
        {/* Orbit Ring 1 */}
        <div
          className="absolute inset-2 rounded-full border-2 border-dashed opacity-50 animate-gyro-alpha pointer-events-none"
          style={{ borderColor: coreColor }}
        />

        {/* Orbit Ring 2 */}
        <div
          className="absolute inset-6 rounded-full border border-dotted opacity-60 animate-gyro-beta pointer-events-none"
          style={{ borderColor: '#38BDF8' }}
        />

        {/* Orbit Ring 3 */}
        <div
          className="absolute inset-10 rounded-full border border-solid opacity-40 animate-gyro-gamma pointer-events-none"
          style={{ borderColor: '#EC4899' }}
        />

        {/* Orbiting Satellite Data Nodes */}
        <div className="absolute inset-0 animate-gyro-alpha pointer-events-none">
          <div
            className="absolute top-0 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full shadow-lg"
            style={{
              backgroundColor: coreColor,
              boxShadow: `0 0 14px ${coreColor}`
            }}
          />
        </div>
        <div className="absolute inset-0 animate-gyro-beta pointer-events-none">
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rounded-full shadow-lg"
            style={{
              backgroundColor: '#38BDF8',
              boxShadow: '0 0 12px #38BDF8'
            }}
          />
        </div>

        {/* Central 3D Quantum Plasma Sphere */}
        <div
          className={`relative w-22 h-22 sm:w-26 sm:h-26 rounded-full flex items-center justify-center transition-all duration-700 shadow-2xl ${
            isAnalyzing ? 'scale-110 animate-pulse' : 'animate-core-3d'
          }`}
          style={{
            background: `radial-gradient(circle at 35% 35%, #ffffff 0%, ${coreColor} 55%, #030407 95%)`,
            boxShadow: `0 0 45px ${glowColor}, inset 0 0 22px rgba(255,255,255,0.7)`
          }}
        >
          {/* Specular Inner Glint */}
          <div className="absolute top-3 left-3.5 w-6 h-3 rounded-full bg-white/70 blur-[1px] rotate-[-25deg]" />

          {/* Central Neural Icon */}
          <div className="relative z-10 flex flex-col items-center justify-center text-white drop-shadow-md">
            <Brain className="w-8 h-8 sm:w-10 sm:h-10 text-white animate-pulse" />
          </div>
        </div>

        {/* Concentric Aura Ring */}
        <div
          className="absolute inset-0 rounded-full border border-white/10 opacity-30 animate-ping pointer-events-none"
          style={{ animationDuration: '4s' }}
        />
      </div>

      {/* Dynamic Emotion Badge & Readout */}
      <div className="w-full flex flex-col items-center gap-2 z-10 mt-1">
        <div
          className="flex items-center gap-2 px-4 py-1 rounded-full border backdrop-blur-xl shadow-lg transition-all duration-300"
          style={{
            borderColor: `${coreColor}55`,
            backgroundColor: `${coreColor}18`,
            boxShadow: `0 4px 20px ${coreColor}25`
          }}
        >
          <Sparkles className="w-3.5 h-3.5" style={{ color: coreColor }} />
          <span className="text-xs font-bold text-white tracking-tight">
            {currentTheme?.label || emotionName}
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-md bg-black/40 text-slate-300">
            {confidence}%
          </span>
        </div>

        <p className="text-[11px] text-slate-400 font-mono text-center">
          {isAnalyzing
            ? '⚡ Inferring affective state & decision matrix...'
            : 'Listening live across 15 affective states'}
        </p>

        {/* Open Decision Dossier Button */}
        {hasDecisionReady && (
          <button
            onClick={onOpenDecisionModal}
            className="mt-2 w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold font-mono tracking-wide bg-gradient-to-r from-purple-600 via-indigo-600 to-cyan-500 text-white shadow-xl shadow-purple-600/30 hover:scale-[1.03] active:scale-[0.98] transition-all duration-300 border border-white/30 animate-bounce"
          >
            <Zap className="w-4 h-4 fill-current text-yellow-300" />
            <span>OPEN 3D DECISION DOSSIER</span>
          </button>
        )}
      </div>
    </div>
  );
}
