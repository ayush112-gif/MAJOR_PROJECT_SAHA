import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Sparkles, Zap, Radio, ShieldCheck } from 'lucide-react';

/**
 * NEUROBOT MK-IV — Flagship Interactive 3D Hardware Affective Companion
 * Multi-layer anodized titanium chassis, curved obsidian OLED visor,
 * aperture-iris optical eyes with saccadic gaze tracking & emotion morphing,
 * articulated neck gimbal, counter-rotating gyroscopic arc-reactor core,
 * floating magnetic servo arms, dual tilted orbital HUD rings, hover thruster cone,
 * and click-to-wave / energy-pulse interaction.
 */
export default function RobotCharacter3D({
  currentTheme,
  emotionName = 'Calm_Focused',
  confidence = 95.0,
  isAnalyzing = false,
  isListening = false,
  hasDecisionReady = false,
  onOpenDecisionModal = null
}) {
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [isBlinking, setIsBlinking] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [waveTick, setWaveTick] = useState(0);
  const [isWaving, setIsWaving] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(null);

  // Silky damped cursor tracking (lerp interpolation at 60fps — feels robotic-servo smooth)
  useEffect(() => {
    const onMove = (e) => {
      const nx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight - 0.5) * 2));
      targetRef.current = { x: nx, y: ny };
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    const tick = () => {
      const cur = currentRef.current;
      const tgt = targetRef.current;
      const dx = tgt.x - cur.x;
      const dy = tgt.y - cur.y;
      if (Math.abs(dx) > 0.0015 || Math.abs(dy) > 0.0015) {
        cur.x += dx * 0.11;
        cur.y += dy * 0.11;
        setGaze({ x: cur.x, y: cur.y });
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Organic human-like blinking (occasional natural double-blink)
  useEffect(() => {
    let alive = true;
    let timer;
    const scheduleBlink = () => {
      const delay = 2600 + Math.random() * 2800;
      timer = setTimeout(() => {
        if (!alive) return;
        setIsBlinking(true);
        setTimeout(() => {
          if (!alive) return;
          setIsBlinking(false);
          if (Math.random() < 0.24) {
            setTimeout(() => {
              if (!alive) return;
              setIsBlinking(true);
              setTimeout(() => alive && setIsBlinking(false), 120);
            }, 140);
          }
          scheduleBlink();
        }, 145);
      }, delay);
    };
    scheduleBlink();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  const handleInteract = () => {
    setPulseKey((k) => k + 1);
    setIsWaving(true);
    setWaveTick((t) => t + 1);
    setTimeout(() => setIsWaving(false), 1200);
  };

  const coreColor = currentTheme?.color || '#2DD4BF';
  const accentAmber = '#E5A93C';

  // Unique SVG gradient ID prefix so multiple instances never collide
  const uid = useMemo(() => `nb4-${Math.random().toString(36).slice(2, 7)}`, []);

  // Emotional expression state machine
  const expression = useMemo(() => {
    if (isWaving) return 'happy';
    if (isAnalyzing) return 'scanning';
    const e = (emotionName || '').toLowerCase();
    if (e.includes('stress') || e.includes('angry') || e.includes('frustrat')) return 'alert';
    if (e.includes('joy') || e.includes('confident') || e.includes('enthusiastic') || e.includes('hopeful')) return 'happy';
    if (e.includes('burnout') || e.includes('sad') || e.includes('fatigue') || e.includes('melanchol')) return 'soft';
    if (e.includes('anxious') || e.includes('curious') || e.includes('uncertain') || e.includes('fear')) return 'curious';
    return 'calm';
  }, [emotionName, isAnalyzing, isWaving]);

  // Derived parallax offsets (independent depth layers!)
  const headRotX = -gaze.y * 12;
  const headRotY = gaze.x * 16;
  const headShiftX = gaze.x * 6;
  const headShiftY = gaze.y * 4;
  const eyeShiftX = gaze.x * 7.5;
  const eyeShiftY = gaze.y * 4.5;
  const bodyShiftX = gaze.x * 2.5;
  const bodyShiftY = gaze.y * 1.5;

  // Dynamic aperture pupil radius per emotion
  const pupilScale =
    expression === 'curious' ? 1.16 :
    expression === 'alert' ? 0.84 :
    expression === 'soft' ? 0.92 :
    1.0;

  // Render one ultra-detailed aperture-iris optical eye
  const renderEye = (cx, cy, side) => {
    const tilt =
      expression === 'alert' ? (side === 'L' ? 12 : -12) :
      expression === 'soft' ? (side === 'L' ? -9 : 9) :
      expression === 'curious' ? (side === 'L' ? -4 : 5) :
      0;

    if (isBlinking) {
      return (
        <g transform={`translate(${cx}, ${cy})`}>
          <line
            x1="-12" y1="1" x2="12" y2="1"
            stroke={coreColor} strokeWidth="3.2" strokeLinecap="round"
            filter={`url(#${uid}-glow)`}
          />
          <line x1="-10" y1="1" x2="10" y2="1" stroke="#FFFFFF" strokeWidth="1" strokeLinecap="round" opacity="0.85" />
        </g>
      );
    }

    if (expression === 'happy') {
      return (
        <g transform={`translate(${cx}, ${cy + 3})`}>
          <path
            d="M -12 3 Q 0 -13 12 3"
            fill="none" stroke={coreColor} strokeWidth="4.6" strokeLinecap="round"
            filter={`url(#${uid}-glow)`}
          />
          <path
            d="M -9 1 Q 0 -10 9 1"
            fill="none" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.9"
          />
        </g>
      );
    }

    const eyeH = expression === 'soft' ? 10 : expression === 'alert' ? 12 : 14.5;
    const eyeW = expression === 'curious' && side === 'R' ? 13 : 12;

    return (
      <g transform={`translate(${cx}, ${cy}) rotate(${tilt})`}>
        {/* Outer recessed ocular socket ring */}
        <ellipse cx="0" cy="0" rx={eyeW + 3.5} ry={eyeH + 3.2} fill="#020408" opacity="0.7" />
        {/* Primary glowing iris body */}
        <ellipse
          cx="0" cy="0" rx={eyeW} ry={eyeH}
          fill={`url(#${uid}-iris)`}
          filter={`url(#${uid}-glow)`}
        />
        {/* Rotating precision aperture tick ring */}
        <g className={isAnalyzing ? 'nb-spin-fast' : 'nb-spin-slow'} opacity="0.75">
          <circle cx="0" cy="0" r={eyeW * 0.72} fill="none" stroke="#FFFFFF" strokeWidth="0.8" strokeDasharray="2.5 3.5" />
        </g>
        {/* Inner high-luminance optical core */}
        <ellipse
          cx={eyeShiftX * 0.22} cy={eyeShiftY * 0.2}
          rx={5.2 * pupilScale} ry={6 * pupilScale}
          fill="#FFFFFF" opacity="0.92"
        />
        <ellipse
          cx={eyeShiftX * 0.26} cy={eyeShiftY * 0.24}
          rx={2.6 * pupilScale} ry={3.2 * pupilScale}
          fill={coreColor} opacity="0.7"
        />
        {/* Studio specular catchlights (makes eyes feel truly ALIVE!) */}
        <circle cx="-4.2" cy="-5.2" r="2.1" fill="#FFFFFF" opacity="0.95" />
        <circle cx="4.5" cy="4.8" r="1.1" fill="#FFFFFF" opacity="0.55" />

        {/* Soft top eyelid mask for fatigued/sad */}
        {expression === 'soft' && (
          <path d="M -16 -18 L 16 -18 L 16 -2 Q 0 -7 -16 -2 Z" fill="#06080D" opacity="0.92" />
        )}
        {/* Sharper angled visor brow for alert/stress */}
        {expression === 'alert' && (
          <path
            d={side === 'L' ? 'M -16 -18 L 16 -18 L 16 -3 L -16 -10 Z' : 'M -16 -18 L 16 -18 L 16 -10 L -16 -3 Z'}
            fill="#06080D" opacity="0.92"
          />
        )}
      </g>
    );
  };

  // Telemetry state text
  const stateLabel = isAnalyzing
    ? 'SCANNING AFFECT VECTORS'
    : isListening
    ? 'AUDIO CAPTURE ACTIVE'
    : isWaving
    ? 'GREETING RESPONSE'
    : (emotionName || 'Calm_Focused').replace(/_/g, ' ').toUpperCase();

  const barCount = 11;
  const confNum = Number.isFinite(Number(confidence)) ? Math.min(100, Math.max(0, Number(confidence))) : 95;

  return (
    <div className="relative flex flex-col items-center justify-center select-none w-full max-w-[380px] mx-auto">

      {/* Deep multi-layer ambient volumetric aura */}
      <div
        className="absolute w-72 h-72 rounded-full blur-[95px] opacity-28 pointer-events-none transition-all duration-1000"
        style={{
          background: `radial-gradient(circle, ${coreColor} 0%, ${accentAmber}44 55%, transparent 75%)`,
          transform: `translate(${gaze.x * 20}px, ${gaze.y * 14 - 16}px)`
        }}
      />

      {/* Interactive 3D Stage */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Interact with NeuroBot MK-IV"
        onClick={handleInteract}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleInteract()}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative w-[330px] h-[300px] sm:w-[360px] sm:h-[316px] flex items-center justify-center cursor-pointer group focus:outline-none"
        style={{ perspective: '1100px' }}
      >
        {/* Subtle Corner Engineering Reticle Brackets on Hover */}
        <div
          className={`absolute inset-x-4 top-2 bottom-4 pointer-events-none transition-all duration-300 ${
            isHovered ? 'opacity-100 scale-100' : 'opacity-25 scale-[0.97]'
          }`}
        >
          <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t border-l rounded-tl-sm" style={{ borderColor: `${coreColor}90` }} />
          <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t border-r rounded-tr-sm" style={{ borderColor: `${coreColor}90` }} />
          <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l rounded-bl-sm" style={{ borderColor: `${coreColor}90` }} />
          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r rounded-br-sm" style={{ borderColor: `${coreColor}90` }} />

          {/* Tiny micro-HUD coordinate tags */}
          <span className="absolute top-0.5 left-5 text-[8.5px] font-mono tracking-[0.16em] text-zinc-500 uppercase">
            MK-IV // AFFECT_CORE
          </span>
          <span className="absolute top-0.5 right-5 text-[8.5px] font-mono tracking-[0.12em] uppercase" style={{ color: `${coreColor}CC` }}>
            {isAnalyzing ? 'LOCK' : isListening ? 'RX' : 'LIVE'}
          </span>
        </div>

        {/* Soft Anti-Gravity Floor Shadow (breathes inversely with hover height) */}
        <div
          className="absolute bottom-5 w-36 h-5 rounded-full nb-shadow-breathe pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0.85) 0%, ${coreColor}2A 45%, transparent 74%)`,
            filter: 'blur(4px)'
          }}
        />

        {/* BACK 3D Tilted Orbital Gyro Ring (sits BEHIND chassis for real depth!) */}
        <div
          className="absolute w-[290px] h-[290px] pointer-events-none flex items-center justify-center"
          style={{
            transform: `rotateX(72deg) rotateZ(${gaze.x * 12}deg) translateY(34px)`,
            transformStyle: 'preserve-3d'
          }}
        >
          <svg viewBox="0 0 280 280" className="w-full h-full overflow-visible opacity-60">
            <g className={isAnalyzing ? 'nb-spin-fast' : 'nb-spin-slow'}>
              <circle cx="140" cy="140" r="118" fill="none" stroke={coreColor} strokeWidth="1" strokeDasharray="16 10 3 10" opacity="0.55" />
              <circle cx="140" cy="140" r="102" fill="none" stroke="#FFFFFF" strokeWidth="0.6" strokeDasharray="2 7" opacity="0.28" />
              <circle cx="258" cy="140" r="3" fill={coreColor} />
              <circle cx="22" cy="140" r="2.2" fill={accentAmber} />
            </g>
          </svg>
        </div>

        {/* Floating Secondary Inclined Telemetry Ring */}
        <div
          className="absolute w-[260px] h-[260px] pointer-events-none flex items-center justify-center"
          style={{
            transform: `rotateX(65deg) rotateY(-18deg) rotateZ(${-gaze.x * 16}deg) translateY(-12px)`
          }}
        >
          <svg viewBox="0 0 260 260" className="w-full h-full overflow-visible opacity-45">
            <g className="nb-spin-rev">
              <circle cx="130" cy="130" r="106" fill="none" stroke={accentAmber} strokeWidth="0.9" strokeDasharray="40 24 8 24" className="nb-hud-dash" />
              <circle cx="130" cy="24" r="2.4" fill={accentAmber} opacity="0.9" />
            </g>
          </svg>
        </div>

        {/* MAIN FLOATING 3D CHASSIS */}
        <div
          className="relative w-[320px] h-[300px] nb-float transition-transform duration-150 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${headRotX * 0.45}deg) rotateY(${headRotY * 0.45}deg)`
          }}
        >
          <svg
            viewBox="0 0 360 320"
            className="w-full h-full overflow-visible drop-shadow-[0_24px_38px_rgba(0,0,0,0.82)]"
          >
            <defs>
              {/* Anodized Titanium Helmet Gradient */}
              <linearGradient id={`${uid}-shell`} x1="18%" y1="0%" x2="82%" y2="100%">
                <stop offset="0%" stopColor="#3B4254" />
                <stop offset="22%" stopColor="#252B39" />
                <stop offset="68%" stopColor="#141822" />
                <stop offset="100%" stopColor="#0C0F16" />
              </linearGradient>

              {/* Specular Top Rim Sheen */}
              <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.06" />
                <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.58" />
                <stop offset="65%" stopColor="#E5A93C" stopOpacity="0.32" />
                <stop offset="100%" stopColor={coreColor} stopOpacity="0.45" />
              </linearGradient>

              {/* Deep Ceramic Chest Armor Gradient */}
              <linearGradient id={`${uid}-torso`} x1="20%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#2C3344" />
                <stop offset="40%" stopColor="#181C27" />
                <stop offset="100%" stopColor="#0B0D13" />
              </linearGradient>

              {/* Brushed Metallic Sub-plate */}
              <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#4A5266" />
                <stop offset="50%" stopColor="#222733" />
                <stop offset="100%" stopColor="#0F1219" />
              </linearGradient>

              {/* Obsidian Curved Glass Visor */}
              <linearGradient id={`${uid}-visor`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0E131D" />
                <stop offset="42%" stopColor="#05070B" />
                <stop offset="100%" stopColor="#080E16" />
              </linearGradient>

              {/* Diagonal Glass Specular Reflection */}
              <linearGradient id={`${uid}-glass-glint`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>

              {/* Radial Optical Iris */}
              <radialGradient id={`${uid}-iris`} cx="45%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="32%" stopColor={coreColor} />
                <stop offset="88%" stopColor={coreColor} stopOpacity="0.88" />
                <stop offset="100%" stopColor="#062020" />
              </radialGradient>

              {/* Thruster Cone Plasma */}
              <linearGradient id={`${uid}-thruster`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="28%" stopColor={coreColor} stopOpacity="0.78" />
                <stop offset="100%" stopColor={coreColor} stopOpacity="0" />
              </linearGradient>

              {/* Reactor Core Radial Glow */}
              <radialGradient id={`${uid}-reactor`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="35%" stopColor={coreColor} stopOpacity="0.95" />
                <stop offset="72%" stopColor={coreColor} stopOpacity="0.25" />
                <stop offset="100%" stopColor={coreColor} stopOpacity="0" />
              </radialGradient>

              {/* Micro OLED Pixel Matrix Pattern */}
              <pattern id={`${uid}-oled`} width="5" height="5" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="0.65" fill={coreColor} opacity="0.14" />
              </pattern>

              {/* Glow Filter */}
              <filter id={`${uid}-glow`} x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              <filter id={`${uid}-softglow`} x="-60%" y="-60%" width="220%" height="220%">
                <feGaussianBlur stdDeviation="6.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>

              {/* Clip path for OLED visor */}
              <clipPath id={`${uid}-visor-clip`}>
                <rect x="122" y="76" width="116" height="68" rx="22" />
              </clipPath>
            </defs>

            {/* Click-triggered energy ripple shockwave */}
            {pulseKey > 0 && (
              <circle
                key={pulseKey}
                cx="180" cy="218" r="38"
                fill="none" stroke={coreColor} strokeWidth="2.4"
                className="nb-ripple-out"
                style={{ pointerEvents: 'none' }}
              />
            )}

            {/* === ANTI-GRAVITY VENTRAL THRUSTER PLASMA === */}
            <g transform={`translate(${bodyShiftX * 0.7}, ${bodyShiftY * 0.4})`}>
              {/* Outer exhaust cone */}
              <polygon points="154,264 206,264 196,304 164,304" fill={`url(#${uid}-thruster)`} opacity="0.65" />
              {/* Inner crisp plasma core */}
              <polygon points="168,264 192,264 185,294 175,294" fill="#FFFFFF" opacity="0.55" />
              {/* Thruster nozzle collar */}
              <path d="M 150 258 L 210 258 L 204 267 L 156 267 Z" fill={`url(#${uid}-metal)`} stroke="#475569" strokeWidth="0.9" />
              <ellipse cx="180" cy="267" rx="22" ry="4" fill={coreColor} opacity="0.85" filter={`url(#${uid}-glow)`} />
              <ellipse cx="180" cy="267" rx="11" ry="2" fill="#FFFFFF" opacity="0.9" />
            </g>

            {/* === TORSO & ARTICULATED SERVO ARMS LAYER === */}
            <g transform={`translate(${bodyShiftX}, ${bodyShiftY})`}>

              {/* LEFT FLOATING MAGNETIC ARM */}
              <g transform={`translate(${gaze.x * -1.8}, ${gaze.y * 4}) rotate(${gaze.x * 5}, 100, 206)`}>
                {/* Magnetic flux rings between shoulder & arm */}
                <line x1="126" y1="196" x2="112" y2="196" stroke={coreColor} strokeWidth="1.2" strokeDasharray="2 3" opacity="0.65" />
                <line x1="126" y1="202" x2="112" y2="202" stroke={coreColor} strokeWidth="0.9" strokeDasharray="2 3" opacity="0.4" />
                {/* Shoulder pauldron */}
                <ellipse cx="101" cy="197" rx="14" ry="11" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                <circle cx="96" cy="195" r="2.2" fill={coreColor} opacity="0.85" />
                {/* Sculpted forearm pod */}
                <path
                  d="M 88 202 C 83 220, 86 242, 95 250 C 102 256, 110 250, 111 238 L 112 204 Z"
                  fill={`url(#${uid}-shell)`} stroke="rgba(255,255,255,0.18)" strokeWidth="1.1"
                />
                {/* Panel seam & wrist cuff */}
                <path d="M 87 224 Q 99 228 111 224" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                <path d="M 89 239 Q 100 242 110 239" fill="none" stroke={coreColor} strokeWidth="1.5" opacity="0.7" />
                {/* Palm emitter node */}
                <ellipse cx="99" cy="249" rx="5.5" ry="2.6" fill={coreColor} opacity="0.75" filter={`url(#${uid}-glow)`} />
              </g>

              {/* RIGHT FLOATING MAGNETIC ARM (waves on click!) */}
              <g className={isWaving ? 'nb-arm-wave' : ''}>
                <g transform={`translate(${gaze.x * 1.8}, ${-gaze.y * 4}) rotate(${-gaze.x * 5}, 260, 206)`}>
                  <line x1="234" y1="196" x2="248" y2="196" stroke={coreColor} strokeWidth="1.2" strokeDasharray="2 3" opacity="0.65" />
                  <line x1="234" y1="202" x2="248" y2="202" stroke={coreColor} strokeWidth="0.9" strokeDasharray="2 3" opacity="0.4" />
                  <ellipse cx="259" cy="197" rx="14" ry="11" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                  <circle cx="264" cy="195" r="2.2" fill={coreColor} opacity="0.85" />
                  <path
                    d="M 272 202 C 277 220, 274 242, 265 250 C 258 256, 250 250, 249 238 L 248 204 Z"
                    fill={`url(#${uid}-shell)`} stroke="rgba(255,255,255,0.18)" strokeWidth="1.1"
                  />
                  <path d="M 273 224 Q 261 228 249 224" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
                  <path d="M 271 239 Q 260 242 250 239" fill="none" stroke={coreColor} strokeWidth="1.5" opacity="0.7" />
                  <ellipse cx="261" cy="249" rx="5.5" ry="2.6" fill={coreColor} opacity="0.75" filter={`url(#${uid}-glow)`} />
                </g>
              </g>

              {/* === SCULPTED CHASSIS / TORSO === */}
              {/* Lower tapered pelvic shell */}
              <path
                d="M 134 226 L 226 226 L 214 256 Q 211 262 204 262 L 156 262 Q 149 262 146 256 Z"
                fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.14)" strokeWidth="1"
              />
              {/* Main contoured armored chest shell */}
              <path
                d="M 132 178 Q 180 166 228 178 Q 238 184 236 202 L 228 238 Q 224 250 208 252 L 152 252 Q 136 250 132 238 L 124 202 Q 122 184 132 178 Z"
                fill={`url(#${uid}-torso)`}
                stroke={`url(#${uid}-rim)`}
                strokeWidth="1.6"
              />
              {/* Recessed chest seam bevel */}
              <path
                d="M 140 185 Q 180 176 220 185 L 215 232 Q 180 243 145 232 Z"
                fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="1"
              />
              {/* Side Cooling Rib Vents (industrial detail!) */}
              <g opacity="0.75">
                <line x1="130" y1="205" x2="139" y2="207" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="132" y1="213" x2="141" y2="215" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="134" y1="221" x2="142" y2="222" stroke={coreColor} strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
                <line x1="230" y1="205" x2="221" y2="207" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="228" y1="213" x2="219" y2="215" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="226" y1="221" x2="218" y2="222" stroke={coreColor} strokeWidth="1.2" strokeLinecap="round" opacity="0.6" />
              </g>
              {/* Tiny Micro Hex Fasteners */}
              <circle cx="145" cy="189" r="1.4" fill="#64748B" />
              <circle cx="215" cy="189" r="1.4" fill="#64748B" />
              <circle cx="151" cy="242" r="1.3" fill="#475569" />
              <circle cx="209" cy="242" r="1.3" fill="#475569" />
              {/* Upper Chest 3-LED Telemetry Strip */}
              <g>
                <rect x="163" y="182" width="34" height="5" rx="2.5" fill="#06080D" stroke="rgba(255,255,255,0.12)" strokeWidth="0.6" />
                <circle cx="170" cy="184.5" r="1.4" fill={coreColor} opacity="0.95" />
                <circle cx="180" cy="184.5" r="1.4" fill={isAnalyzing ? accentAmber : '#10B981'} opacity="0.95" />
                <circle cx="190" cy="184.5" r="1.4" fill={isListening ? '#F05D5E' : coreColor} opacity={isListening ? 1 : 0.4} />
              </g>

              {/* === GYROSCOPIC ARC-REACTOR HEART CORE === */}
              <g transform="translate(180, 214)">
                {/* Outer knurled metallic bezel */}
                <circle cx="0" cy="0" r="24" fill="#080A10" stroke={`url(#${uid}-metal)`} strokeWidth="3.2" />
                <circle cx="0" cy="0" r="21" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
                {/* Soft ambient core glow behind segments */}
                <circle cx="0" cy="0" r="19" fill={`url(#${uid}-reactor)`} opacity="0.8" />
                {/* Counter-rotating segmented turbine ring */}
                <g className={isAnalyzing ? 'nb-spin-fast' : 'nb-spin-slow'}>
                  <circle
                    cx="0" cy="0" r="16.5"
                    fill="none" stroke={coreColor} strokeWidth="2.6"
                    strokeDasharray="6 4.4" opacity="0.95"
                  />
                </g>
                {/* Inner amber calibration ring */}
                <g className="nb-spin-rev">
                  <circle
                    cx="0" cy="0" r="11.5"
                    fill="none" stroke={accentAmber} strokeWidth="1.2"
                    strokeDasharray="9 7" opacity="0.82"
                  />
                </g>
                {/* Radiant central plasma lens */}
                <circle cx="0" cy="0" r="7.5" fill={coreColor} filter={`url(#${uid}-glow)`} />
                <circle cx="0" cy="0" r="4.2" fill="#FFFFFF" opacity="0.95" />
                <circle cx="-2" cy="-2" r="1.3" fill="#FFFFFF" opacity="1" />
              </g>
            </g>

            {/* === ARTICULATED HYDRAULIC NECK GIMBAL === */}
            <g transform={`translate(${(headShiftX + bodyShiftX) * 0.5}, ${bodyShiftY})`}>
              <rect x="163" y="152" width="34" height="26" rx="6" fill="#0A0D13" stroke="rgba(255,255,255,0.12)" strokeWidth="0.9" />
              <line x1="164" y1="159" x2="196" y2="159" stroke="#334155" strokeWidth="2" />
              <line x1="164" y1="165" x2="196" y2="165" stroke="#1E293B" strokeWidth="2" />
              <line x1="164" y1="171" x2="196" y2="171" stroke="#334155" strokeWidth="2" />
              {/* Vertical fiber-optic power spine */}
              <line x1="180" y1="153" x2="180" y2="177" stroke={coreColor} strokeWidth="1.8" opacity="0.7" />
              {/* Side hydraulic struts */}
              <line x1="168" y1="154" x2="162" y2="176" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="192" y1="154" x2="198" y2="176" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
            </g>

            {/* === SCULPTED HEAD ASSEMBLY (HIGHER PARALLAX = TRUE 3D DEPTH!) === */}
            <g transform={`translate(${headShiftX}, ${headShiftY}) rotate(${gaze.x * 4}, 180, 114)`}>

              {/* Top Dual-Fin Telemetry Antenna Array */}
              <g>
                {/* Radio pulse ripples when active */}
                {(isListening || isAnalyzing) && (
                  <>
                    <circle cx="180" cy="24" r="10" fill="none" stroke={coreColor} strokeWidth="1.2" className="nb-ripple-out" />
                  </>
                )}
                {/* Rear angled stabilizer fin */}
                <path d="M 164 56 L 156 38 L 162 37 L 171 55 Z" fill="#2A3142" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
                <path d="M 196 56 L 204 38 L 198 37 L 189 55 Z" fill="#2A3142" stroke="rgba(255,255,255,0.18)" strokeWidth="0.7" />
                {/* Center mast */}
                <rect x="176.5" y="34" width="7" height="22" rx="3" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />
                <line x1="180" y1="36" x2="180" y2="52" stroke={coreColor} strokeWidth="1.2" opacity="0.7" />
                {/* Beacon Dome */}
                <g className="nb-beacon">
                  <circle cx="180" cy="26" r="8" fill={coreColor} opacity="0.28" filter={`url(#${uid}-softglow)`} />
                  <circle cx="180" cy="26" r="5" fill={coreColor} stroke="#FFFFFF" strokeWidth="0.9" />
                  <circle cx="178.4" cy="24.2" r="1.5" fill="#FFFFFF" opacity="0.95" />
                </g>
              </g>

              {/* Left Precision Ear-Transducer Pod */}
              <g>
                <rect x="85" y="88" width="16" height="44" rx="7" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                <rect x="78" y="96" width="9" height="28" rx="4" fill="#131720" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
                <rect x="81" y="100" width="3" height="20" rx="1.5" fill={coreColor} filter={`url(#${uid}-glow)`} />
                {/* Acoustic louver lines */}
                <line x1="91" y1="97" x2="96" y2="97" stroke="#090C12" strokeWidth="1.6" />
                <line x1="91" y1="103" x2="96" y2="103" stroke="#090C12" strokeWidth="1.6" />
                <line x1="91" y1="109" x2="96" y2="109" stroke="#090C12" strokeWidth="1.6" />
                <line x1="91" y1="115" x2="96" y2="115" stroke="#090C12" strokeWidth="1.6" />
                <line x1="91" y1="121" x2="96" y2="121" stroke="#090C12" strokeWidth="1.6" />
              </g>

              {/* Right Precision Ear-Transducer Pod */}
              <g>
                <rect x="259" y="88" width="16" height="44" rx="7" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
                <rect x="273" y="96" width="9" height="28" rx="4" fill="#131720" stroke="rgba(255,255,255,0.15)" strokeWidth="0.8" />
                <rect x="276" y="100" width="3" height="20" rx="1.5" fill={coreColor} filter={`url(#${uid}-glow)`} />
                <line x1="264" y1="97" x2="269" y2="97" stroke="#090C12" strokeWidth="1.6" />
                <line x1="264" y1="103" x2="269" y2="103" stroke="#090C12" strokeWidth="1.6" />
                <line x1="264" y1="109" x2="269" y2="109" stroke="#090C12" strokeWidth="1.6" />
                <line x1="264" y1="115" x2="269" y2="115" stroke="#090C12" strokeWidth="1.6" />
                <line x1="264" y1="121" x2="269" y2="121" stroke="#090C12" strokeWidth="1.6" />
              </g>

              {/* Main Chamfered Titanium Helmet Outer Shell */}
              <rect
                x="100" y="54" width="160" height="106" rx="42"
                fill={`url(#${uid}-shell)`}
                stroke={`url(#${uid}-rim)`}
                strokeWidth="2"
              />
              {/* Crown armor ridge seam */}
              <path d="M 142 56 Q 180 51 218 56 L 214 66 Q 180 62 146 66 Z" fill="#FFFFFF" opacity="0.06" />
              <line x1="158" y1="54" x2="158" y2="63" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
              <line x1="202" y1="54" x2="202" y2="63" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
              {/* Lower chin chamfer bevel */}
              <path d="M 144 156 Q 180 162 216 156" fill="none" stroke={coreColor} strokeWidth="1.2" opacity="0.45" />
              {/* Side helmet micro-screws */}
              <circle cx="111" cy="84" r="1.4" fill="#64748B" />
              <circle cx="249" cy="84" r="1.4" fill="#64748B" />
              <circle cx="111" cy="136" r="1.4" fill="#64748B" />
              <circle cx="249" cy="136" r="1.4" fill="#64748B" />

              {/* Outer Visor Metallic Bezel Ring */}
              <rect
                x="116" y="70" width="128" height="80" rx="27"
                fill="#07090F" stroke="rgba(255,255,255,0.18)" strokeWidth="1.4"
              />

              {/* DEEP CURVED OBSIDIAN OLED VISOR */}
              <g clipPath={`url(#${uid}-visor-clip)`}>
                <rect x="122" y="76" width="116" height="68" rx="22" fill={`url(#${uid}-visor)`} />
                {/* Micro OLED pixel dot grid */}
                <rect x="122" y="76" width="116" height="68" fill={`url(#${uid}-oled)`} />
                {/* Subtle radial backlight behind eyes */}
                <ellipse
                  cx={180 + eyeShiftX * 0.5} cy={107 + eyeShiftY * 0.4}
                  rx="48" ry="26"
                  fill={coreColor} opacity={isAnalyzing ? 0.2 : 0.11}
                />

                {/* EXPRESSIVE APERTURE-IRIS EYES (smoothly track cursor!) */}
                <g transform={`translate(${eyeShiftX}, ${eyeShiftY})`}>
                  {renderEye(155, 104, 'L')}
                  {renderEye(205, 104, 'R')}
                </g>

                {/* LOWER VISOR: Dynamic Smile / 11-Bar OLED Voice Spectrum */}
                {isListening ? (
                  <g transform="translate(148, 130)">
                    {Array.from({ length: barCount }).map((_, i) => {
                      const h = 4 + Math.sin((i / (barCount - 1)) * Math.PI) * 9;
                      return (
                        <rect
                          key={i}
                          x={i * 5.8}
                          y={-h / 2}
                          width="3.2"
                          height={h}
                          rx="1.6"
                          fill={i % 2 === 0 ? coreColor : accentAmber}
                          className="nb-eq-bar"
                          style={{
                            animation: `nb-eq ${0.42 + (i % 4) * 0.11}s ease-in-out ${i * 0.06}s infinite`
                          }}
                        />
                      );
                    })}
                  </g>
                ) : isWaving || expression === 'happy' ? (
                  <path
                    d="M 168 128 Q 180 137 192 128"
                    fill="none" stroke={coreColor} strokeWidth="2.4" strokeLinecap="round"
                    filter={`url(#${uid}-glow)`}
                  />
                ) : expression === 'soft' ? (
                  <path
                    d="M 171 132 Q 180 128 189 132"
                    fill="none" stroke={coreColor} strokeWidth="1.8" strokeLinecap="round" opacity="0.6"
                  />
                ) : (
                  <path
                    d="M 167 130 Q 180 134 193 130"
                    fill="none" stroke={coreColor} strokeWidth="1.8" strokeLinecap="round" opacity="0.58"
                  />
                )}

                {/* Laser Horizontal Sweep when Analyzing */}
                {isAnalyzing && (
                  <g className="nb-scan-sweep">
                    <rect x="122" y="108" width="116" height="3.5" fill={coreColor} opacity="0.85" filter={`url(#${uid}-glow)`} />
                    <rect x="122" y="100" width="116" height="10" fill={coreColor} opacity="0.14" />
                  </g>
                )}

                {/* Subtle Visor Corner Targeting Brackets */}
                <g opacity={isAnalyzing || isHovered ? 0.75 : 0.22} stroke={coreColor} strokeWidth="1" fill="none">
                  <path d="M 130 89 L 130 84 L 136 84" />
                  <path d="M 230 89 L 230 84 L 224 84" />
                  <path d="M 130 131 L 130 136 L 136 136" />
                  <path d="M 230 131 L 230 136 L 224 136" />
                </g>

                {/* Curved Diagonal Glass Specular Reflection */}
                <path
                  d="M 122 76 L 198 76 Q 160 108 122 124 Z"
                  fill={`url(#${uid}-glass-glint)`}
                  pointerEvents="none"
                />
                {/* Crisp top inner glass arc reflection */}
                <path
                  d="M 142 80 Q 180 76 218 80"
                  fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.32" strokeLinecap="round"
                />
              </g>
            </g>
          </svg>
        </div>

        {/* Tiny subtle interaction caption that fades in on hover */}
        <div
          className={`absolute bottom-1 px-2.5 py-0.5 rounded-full bg-[#0F1115]/90 border border-[#2A303C] text-[9.5px] font-mono tracking-wider text-zinc-400 transition-all duration-200 pointer-events-none ${
            isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
          }`}
        >
          {waveTick > 0 && isWaving ? 'SYS.ACK // HELLO!' : 'CLICK TO INTERACT • GAZE ACTIVE'}
        </div>
      </div>

      {/* PRECISION TELEMETRY STATUS CAPSULE */}
      <div className="w-full flex flex-col items-center gap-2 z-10 -mt-1">
        <div
          className="relative overflow-hidden flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border bg-[#0F1115]/90 backdrop-blur-md shadow-xl transition-all duration-300"
          style={{
            borderColor: `${coreColor}4D`,
            boxShadow: `0 6px 24px rgba(0,0,0,0.55), 0 0 18px ${coreColor}18`
          }}
        >
          {/* Live pulsing indicator dot */}
          <span className="relative flex h-2 w-2">
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-70"
              style={{ backgroundColor: isListening ? '#F05D5E' : coreColor }}
            />
            <span
              className="relative inline-flex rounded-full h-2 w-2"
              style={{ backgroundColor: isListening ? '#F05D5E' : coreColor }}
            />
          </span>

          <Sparkles className="w-3 h-3 shrink-0" style={{ color: coreColor }} />

          <span className="text-[11.5px] font-semibold text-[#ECEEF2] tracking-tight whitespace-nowrap">
            NeuroBot <span className="text-zinc-500 font-normal">MK-IV</span> · {currentTheme?.label || emotionName}
          </span>

          <span
            className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-[#181C24] border border-[#282E3A] font-semibold"
            style={{ color: coreColor }}
          >
            {confNum.toFixed(0)}%
          </span>

          {/* Razor-thin confidence bar along bottom edge of pill */}
          <span
            className="absolute bottom-0 left-0 h-[1.5px] transition-all duration-700"
            style={{ width: `${confNum}%`, backgroundColor: coreColor, opacity: 0.7 }}
          />
        </div>

        {/* Sub-telemetry status line */}
        <div className="flex items-center gap-2 text-[10px] font-mono tracking-[0.12em] text-zinc-500">
          <Radio className="w-3 h-3" style={{ color: isAnalyzing || isListening ? accentAmber : `${coreColor}99` }} />
          <span>{stateLabel}</span>
          <span className="text-zinc-700">•</span>
          <span className="flex items-center gap-1 text-zinc-500">
            <ShieldCheck className="w-3 h-3 text-emerald-500/80" />
            <span>XAI READY</span>
          </span>
        </div>

        {/* Refined Architectural Decision Dossier Button */}
        {hasDecisionReady && (
          <button
            onClick={onOpenDecisionModal}
            className="mt-1.5 flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-[11px] font-mono font-semibold tracking-wider uppercase text-[#0B0C0E] transition-all duration-200 hover:brightness-110 active:scale-[0.98] shadow-lg"
            style={{
              background: `linear-gradient(135deg, ${accentAmber} 0%, ${coreColor} 100%)`,
              boxShadow: `0 8px 24px ${accentAmber}30`
            }}
          >
            <Zap className="w-3.5 h-3.5 fill-current" />
            <span>Open Decision Dossier</span>
          </button>
        )}
      </div>
    </div>
  );
}
