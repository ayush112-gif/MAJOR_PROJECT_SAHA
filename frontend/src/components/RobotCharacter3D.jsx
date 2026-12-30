import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Sparkles, Zap, Radio, ShieldCheck } from 'lucide-react';

const REACTION_LINES = [
  'Hey! Ready when you are',
  'Sensing your focus…',
  'Need help deciding?',
  'All systems nominal',
  'Try Live Voice anytime!'
];

/**
 * NEUROBOT MK-V — Flagship Interactive 3D Hardware Affective Companion
 * Sculpted anodized titanium chassis, curved obsidian OLED visor with brow micro-LEDs,
 * dual aperture-iris eyes with saccadic gaze tracking & emotion morphing,
 * articulated hydraulic neck gimbal + angled collar armor fins,
 * live chest ECG/neural waveform strip + counter-rotating gyroscopic arc-reactor core,
 * floating magnetic servo arms with wrist stabilizers,
 * 2 orbiting holographic micro-drones, rising anti-gravity energy motes,
 * and click-to-wave + floating speech bubble reactions.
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
  const [isWaving, setIsWaving] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [bubbleText, setBubbleText] = useState('');
  const [bubbleKey, setBubbleKey] = useState(0);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(null);
  const reactIdxRef = useRef(0);
  const idleSaccadeRef = useRef({ x: 0, y: 0, lastMove: Date.now() });

  // Silky 60fps damped cursor gaze tracking + subtle autonomous idle eye saccades
  useEffect(() => {
    const onMove = (e) => {
      const nx = Math.max(-1, Math.min(1, (e.clientX / window.innerWidth - 0.5) * 2));
      const ny = Math.max(-1, Math.min(1, (e.clientY / window.innerHeight - 0.5) * 2));
      targetRef.current = { x: nx, y: ny };
      idleSaccadeRef.current.lastMove = Date.now();
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    const saccadeTimer = setInterval(() => {
      if (Date.now() - idleSaccadeRef.current.lastMove > 3200) {
        idleSaccadeRef.current.x = (Math.random() - 0.5) * 0.45;
        idleSaccadeRef.current.y = (Math.random() - 0.5) * 0.3;
        targetRef.current = { x: idleSaccadeRef.current.x, y: idleSaccadeRef.current.y };
      }
    }, 2600);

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
      clearInterval(saccadeTimer);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Organic human-like blinking (occasional natural double-blink)
  useEffect(() => {
    let alive = true;
    let timer;
    const scheduleBlink = () => {
      const delay = 2500 + Math.random() * 2900;
      timer = setTimeout(() => {
        if (!alive) return;
        setIsBlinking(true);
        setTimeout(() => {
          if (!alive) return;
          setIsBlinking(false);
          if (Math.random() < 0.25) {
            setTimeout(() => {
              if (!alive) return;
              setIsBlinking(true);
              setTimeout(() => alive && setIsBlinking(false), 120);
            }, 135);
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
    const nextLine = REACTION_LINES[reactIdxRef.current % REACTION_LINES.length];
    reactIdxRef.current += 1;
    setBubbleText(nextLine);
    setBubbleKey((k) => k + 1);
    setTimeout(() => setIsWaving(false), 1200);
    setTimeout(() => setBubbleText(''), 2650);
  };

  // Cohesive NeuroDecide / Material You Blue-Lavender-Coral palette
  const coreColor = currentTheme?.color || '#A8C7FA';
  const accentBlue = '#4285F4';
  const accentLavender = '#9B72CB';
  const accentCoral = '#D96570';

  const uid = useMemo(() => `nb5-${Math.random().toString(36).slice(2, 7)}`, []);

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

  const headRotX = -gaze.y * 13;
  const headRotY = gaze.x * 17;
  const headShiftX = gaze.x * 6.5;
  const headShiftY = gaze.y * 4.5;
  const eyeShiftX = gaze.x * 8;
  const eyeShiftY = gaze.y * 4.8;
  const bodyShiftX = gaze.x * 2.6;
  const bodyShiftY = gaze.y * 1.6;

  const pupilScale =
    expression === 'curious' ? 1.18 :
    expression === 'alert' ? 0.84 :
    expression === 'soft' ? 0.92 :
    1.0;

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
            x1="-12.5" y1="1" x2="12.5" y2="1"
            stroke={coreColor} strokeWidth="3.4" strokeLinecap="round"
            filter={`url(#${uid}-glow)`}
          />
          <line x1="-10" y1="1" x2="10" y2="1" stroke="#FFFFFF" strokeWidth="1.1" strokeLinecap="round" opacity="0.9" />
        </g>
      );
    }

    if (expression === 'happy') {
      return (
        <g transform={`translate(${cx}, ${cy + 3})`}>
          <path
            d="M -12.5 3 Q 0 -13.5 12.5 3"
            fill="none" stroke={coreColor} strokeWidth="4.8" strokeLinecap="round"
            filter={`url(#${uid}-glow)`}
          />
          <path
            d="M -9.5 1 Q 0 -10.5 9.5 1"
            fill="none" stroke="#FFFFFF" strokeWidth="1.7" strokeLinecap="round" opacity="0.95"
          />
        </g>
      );
    }

    const eyeH = expression === 'soft' ? 10 : expression === 'alert' ? 12 : 14.5;
    const eyeW = expression === 'curious' && side === 'R' ? 13.5 : 12.2;

    return (
      <g transform={`translate(${cx}, ${cy}) rotate(${tilt})`}>
        <ellipse cx="0" cy="0" rx={eyeW + 4} ry={eyeH + 3.6} fill="#020408" opacity="0.78" />
        <ellipse cx="0" cy="0" rx={eyeW} ry={eyeH} fill={`url(#${uid}-iris)`} filter={`url(#${uid}-glow)`} />
        <g className={isAnalyzing ? 'nb-spin-fast' : 'nb-spin-slow'} opacity="0.8">
          <circle cx="0" cy="0" r={eyeW * 0.74} fill="none" stroke="#FFFFFF" strokeWidth="0.8" strokeDasharray="2.5 3.4" />
        </g>
        <ellipse
          cx={eyeShiftX * 0.22} cy={eyeShiftY * 0.2}
          rx={5.3 * pupilScale} ry={6.1 * pupilScale}
          fill="#FFFFFF" opacity="0.94"
        />
        <ellipse
          cx={eyeShiftX * 0.27} cy={eyeShiftY * 0.24}
          rx={2.7 * pupilScale} ry={3.3 * pupilScale}
          fill={coreColor} opacity="0.72"
        />
        <circle cx="-4.3" cy="-5.3" r="2.2" fill="#FFFFFF" opacity="0.96" />
        <circle cx="4.6" cy="4.9" r="1.2" fill="#FFFFFF" opacity="0.58" />

        {expression === 'soft' && (
          <path d="M -16 -18 L 16 -18 L 16 -2 Q 0 -7 -16 -2 Z" fill="#06080D" opacity="0.92" />
        )}
        {expression === 'alert' && (
          <path
            d={side === 'L' ? 'M -16 -18 L 16 -18 L 16 -3 L -16 -10 Z' : 'M -16 -18 L 16 -18 L 16 -10 L -16 -3 Z'}
            fill="#06080D" opacity="0.92"
          />
        )}
      </g>
    );
  };

  const stateLabel = isAnalyzing
    ? 'ANALYZING SIGNALS'
    : isListening
    ? 'AUDIO CAPTURE LIVE'
    : isWaving
    ? 'HELLO THERE'
    : (emotionName || 'Calm_Focused').replace(/_/g, ' ').toUpperCase();

  const barCount = 11;
  const confNum = Number.isFinite(Number(confidence)) ? Math.min(100, Math.max(0, Number(confidence))) : 95;
  const ecgFast = isAnalyzing || expression === 'alert';

  return (
    <div className="relative flex flex-col items-center justify-center select-none w-full max-w-[400px] mx-auto">

      {/* Deep volumetric aura (Blue -> Lavender -> Core Emotion tint) */}
      <div
        className="absolute w-72 h-72 rounded-full blur-[95px] opacity-30 pointer-events-none transition-all duration-1000"
        style={{
          background: `radial-gradient(circle, ${coreColor} 0%, ${accentLavender}55 48%, ${accentBlue}22 72%, transparent 80%)`,
          transform: `translate(${gaze.x * 22}px, ${gaze.y * 14 - 16}px)`
        }}
      />

      {/* Interactive 3D Stage */}
      <div
        role="button"
        tabIndex={0}
        aria-label="Interact with NeuroBot MK-V"
        onClick={handleInteract}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleInteract()}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        className="relative w-[340px] h-[306px] sm:w-[376px] sm:h-[322px] flex items-center justify-center cursor-pointer group focus:outline-none"
        style={{ perspective: '1150px' }}
      >
        {/* Floating Click Reaction Speech Bubble */}
        {bubbleText && (
          <div
            key={bubbleKey}
            className="nb-bubble-pop absolute top-2 right-0 sm:-right-2 z-30 px-3 py-1.5 rounded-2xl rounded-bl-sm bg-[#1E1F20]/95 border border-[#A8C7FA]/40 shadow-[0_8px_28px_rgba(0,0,0,0.65)] text-[11px] font-medium text-[#E3E3E3] whitespace-nowrap backdrop-blur-md pointer-events-none"
          >
            {bubbleText}
          </div>
        )}

        {/* Corner Engineering Reticle Brackets */}
        <div
          className={`absolute inset-x-4 top-2 bottom-4 pointer-events-none transition-all duration-300 ${
            isHovered ? 'opacity-100 scale-100' : 'opacity-20 scale-[0.97]'
          }`}
        >
          <span className="absolute top-0 left-0 w-3.5 h-3.5 border-t border-l rounded-tl-sm" style={{ borderColor: `${coreColor}95` }} />
          <span className="absolute top-0 right-0 w-3.5 h-3.5 border-t border-r rounded-tr-sm" style={{ borderColor: `${accentLavender}95` }} />
          <span className="absolute bottom-0 left-0 w-3.5 h-3.5 border-b border-l rounded-bl-sm" style={{ borderColor: `${accentLavender}95` }} />
          <span className="absolute bottom-0 right-0 w-3.5 h-3.5 border-b border-r rounded-br-sm" style={{ borderColor: `${coreColor}95` }} />

          <span className="absolute top-0.5 left-5 text-[8.5px] font-mono tracking-[0.16em] text-[#8E918F] uppercase">
            MK-V // NEURO_CORE
          </span>
          <span className="absolute top-0.5 right-5 text-[8.5px] font-mono tracking-[0.12em] uppercase" style={{ color: coreColor }}>
            {isAnalyzing ? 'SCAN' : isListening ? 'RX' : 'LIVE'}
          </span>
        </div>

        {/* Soft Anti-Gravity Floor Shadow */}
        <div
          className="absolute bottom-4 w-40 h-5 rounded-full nb-shadow-breathe pointer-events-none"
          style={{
            background: `radial-gradient(ellipse at center, rgba(0,0,0,0.88) 0%, ${coreColor}33 48%, transparent 76%)`,
            filter: 'blur(5px)'
          }}
        />

        {/* 2 Orbiting Holographic Micro-Drones */}
        <div className="pointer-events-none absolute top-[106px] left-[52px] z-20 nb-drone-1">
          <div className="relative flex items-center justify-center">
            <span className="w-3 h-3 rounded-full bg-[#1E1F20] border border-[#A8C7FA]/80 shadow-[0_0_12px_rgba(66,133,244,0.8)] flex items-center justify-center">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C2E7FF]" />
            </span>
          </div>
        </div>
        <div className="pointer-events-none absolute top-[148px] right-[58px] z-20 nb-drone-2">
          <div className="relative flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-full bg-[#1E1F20] border border-[#9B72CB]/80 shadow-[0_0_12px_rgba(155,114,203,0.85)] flex items-center justify-center">
              <span className="w-1 h-1 rounded-full bg-[#FCE7F3]" />
            </span>
          </div>
        </div>

        {/* BACK 3D Tilted Orbital Gyro Ring */}
        <div
          className="absolute w-[305px] h-[305px] pointer-events-none flex items-center justify-center"
          style={{
            transform: `rotateX(73deg) rotateZ(${gaze.x * 13}deg) translateY(34px)`,
            transformStyle: 'preserve-3d'
          }}
        >
          <svg viewBox="0 0 280 280" className="w-full h-full overflow-visible opacity-65">
            <g className={isAnalyzing ? 'nb-spin-fast' : 'nb-spin-slow'}>
              <circle cx="140" cy="140" r="120" fill="none" stroke={accentBlue} strokeWidth="1.2" strokeDasharray="24 12 4 12" opacity="0.6" />
              <circle cx="140" cy="140" r="103" fill="none" stroke="#FFFFFF" strokeWidth="0.6" strokeDasharray="2 7" opacity="0.28" />
              <circle cx="260" cy="140" r="3.2" fill={coreColor} />
              <circle cx="20" cy="140" r="2.6" fill={accentLavender} />
            </g>
          </svg>
        </div>

        {/* Secondary Inclined Telemetry Ring */}
        <div
          className="absolute w-[274px] h-[274px] pointer-events-none flex items-center justify-center"
          style={{
            transform: `rotateX(64deg) rotateY(-20deg) rotateZ(${-gaze.x * 16}deg) translateY(-10px)`
          }}
        >
          <svg viewBox="0 0 260 260" className="w-full h-full overflow-visible opacity-50">
            <g className="nb-spin-rev">
              <circle cx="130" cy="130" r="108" fill="none" stroke={accentLavender} strokeWidth="1" strokeDasharray="44 26 8 22" className="nb-hud-dash" />
              <circle cx="130" cy="22" r="2.6" fill={accentCoral} opacity="0.92" />
            </g>
          </svg>
        </div>

        {/* MAIN FLOATING 3D CHASSIS */}
        <div
          className="relative w-[332px] h-[306px] nb-float transition-transform duration-150 ease-out"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateX(${headRotX * 0.45}deg) rotateY(${headRotY * 0.45}deg)`
          }}
        >
          <svg
            viewBox="0 0 360 320"
            className="w-full h-full overflow-visible drop-shadow-[0_26px_42px_rgba(0,0,0,0.86)]"
          >
            <defs>
              <linearGradient id={`${uid}-shell`} x1="16%" y1="0%" x2="84%" y2="100%">
                <stop offset="0%" stopColor="#434A5E" />
                <stop offset="20%" stopColor="#282E3D" />
                <stop offset="68%" stopColor="#161923" />
                <stop offset="100%" stopColor="#0D0F16" />
              </linearGradient>

              <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.1" />
                <stop offset="30%" stopColor={accentBlue} stopOpacity="0.65" />
                <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.58" />
                <stop offset="82%" stopColor={accentLavender} stopOpacity="0.55" />
                <stop offset="100%" stopColor={accentCoral} stopOpacity="0.48" />
              </linearGradient>

              <linearGradient id={`${uid}-torso`} x1="18%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#31384B" />
                <stop offset="38%" stopColor="#1A1E2B" />
                <stop offset="100%" stopColor="#0C0E14" />
              </linearGradient>

              <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#525B73" />
                <stop offset="50%" stopColor="#252A38" />
                <stop offset="100%" stopColor="#10131B" />
              </linearGradient>

              <linearGradient id={`${uid}-visor`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#0F1420" />
                <stop offset="44%" stopColor="#05070B" />
                <stop offset="100%" stopColor="#08101C" />
              </linearGradient>

              <linearGradient id={`${uid}-glass-glint`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.25" />
                <stop offset="42%" stopColor="#A8C7FA" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
              </linearGradient>

              <radialGradient id={`${uid}-iris`} cx="45%" cy="40%" r="60%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="30%" stopColor={coreColor} />
                <stop offset="86%" stopColor={accentBlue} stopOpacity="0.88" />
                <stop offset="100%" stopColor="#0B1633" />
              </radialGradient>

              <linearGradient id={`${uid}-thruster`} x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
                <stop offset="28%" stopColor={coreColor} stopOpacity="0.8" />
                <stop offset="68%" stopColor={accentLavender} stopOpacity="0.32" />
                <stop offset="100%" stopColor={accentLavender} stopOpacity="0" />
              </linearGradient>

              <radialGradient id={`${uid}-reactor`} cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
                <stop offset="34%" stopColor={coreColor} stopOpacity="0.95" />
                <stop offset="70%" stopColor={accentLavender} stopOpacity="0.3" />
                <stop offset="100%" stopColor={accentLavender} stopOpacity="0" />
              </radialGradient>

              <pattern id={`${uid}-oled`} width="5" height="5" patternUnits="userSpaceOnUse">
                <circle cx="1.5" cy="1.5" r="0.65" fill={coreColor} opacity="0.14" />
              </pattern>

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

              <clipPath id={`${uid}-visor-clip`}>
                <rect x="122" y="76" width="116" height="68" rx="22" />
              </clipPath>
            </defs>

            {/* Click-triggered dual energy ripple shockwave */}
            {pulseKey > 0 && (
              <>
                <circle
                  key={`r1-${pulseKey}`}
                  cx="180" cy="218" r="36"
                  fill="none" stroke={coreColor} strokeWidth="2.4"
                  className="nb-ripple-out" style={{ pointerEvents: 'none' }}
                />
                <circle
                  key={`r2-${pulseKey}`}
                  cx="180" cy="218" r="24"
                  fill="none" stroke={accentLavender} strokeWidth="1.6"
                  className="nb-ripple-out" style={{ pointerEvents: 'none', animationDelay: '0.12s' }}
                />
              </>
            )}

            {/* === ANTI-GRAVITY VENTRAL THRUSTER + RISING ENERGY MOTES === */}
            <g transform={`translate(${bodyShiftX * 0.7}, ${bodyShiftY * 0.4})`}>
              <polygon points="152,264 208,264 198,308 162,308" fill={`url(#${uid}-thruster)`} opacity="0.72" />
              <polygon points="168,264 192,264 185,296 175,296" fill="#FFFFFF" opacity="0.62" />
              <path d="M 148 258 L 212 258 L 206 267 L 154 267 Z" fill={`url(#${uid}-metal)`} stroke="#5F6B85" strokeWidth="0.9" />
              <ellipse cx="180" cy="267" rx="23" ry="4.2" fill={coreColor} opacity="0.9" filter={`url(#${uid}-glow)`} />
              <ellipse cx="180" cy="267" rx="11" ry="2.2" fill="#FFFFFF" opacity="0.95" />

              {/* Rising micro plasma motes */}
              {[
                { cx: 162, cy: 292, r: 1.8, delay: '0s', fill: coreColor },
                { cx: 196, cy: 288, r: 1.5, delay: '0.7s', fill: accentLavender },
                { cx: 176, cy: 296, r: 1.3, delay: '1.4s', fill: '#FFFFFF' },
                { cx: 186, cy: 294, r: 1.6, delay: '2.1s', fill: accentCoral },
                { cx: 148, cy: 274, r: 1.4, delay: '1.0s', fill: coreColor },
                { cx: 214, cy: 272, r: 1.4, delay: '1.8s', fill: accentLavender }
              ].map((m, i) => (
                <circle
                  key={i} cx={m.cx} cy={m.cy} r={m.r} fill={m.fill}
                  className="nb-mote" style={{ animationDelay: m.delay }}
                />
              ))}
            </g>

            {/* === TORSO & ARTICULATED SERVO ARMS === */}
            <g transform={`translate(${bodyShiftX}, ${bodyShiftY})`}>

              {/* Angled Shoulder Collar Armor Fins (Iron-Man / Robotics silhouette) */}
              <path d="M 136 176 L 118 164 L 128 182 Z" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
              <path d="M 224 176 L 242 164 L 232 182 Z" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />

              {/* LEFT FLOATING MAGNETIC ARM + WRIST THRUSTER */}
              <g transform={`translate(${gaze.x * -1.8}, ${gaze.y * 4}) rotate(${gaze.x * 5}, 100, 206)`}>
                <line x1="126" y1="196" x2="112" y2="196" stroke={coreColor} strokeWidth="1.2" strokeDasharray="2 3" opacity="0.7" />
                <line x1="126" y1="202" x2="112" y2="202" stroke={accentLavender} strokeWidth="0.9" strokeDasharray="2 3" opacity="0.5" />
                <ellipse cx="101" cy="197" rx="14.5" ry="11.5" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                <circle cx="96" cy="195" r="2.4" fill={coreColor} filter={`url(#${uid}-glow)`} />
                <path
                  d="M 88 202 C 82 220, 85 242, 95 250 C 102 256, 110 250, 111 238 L 112 204 Z"
                  fill={`url(#${uid}-shell)`} stroke="rgba(255,255,255,0.2)" strokeWidth="1.1"
                />
                <path d="M 87 222 Q 99 226 111 222" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
                <path d="M 89 237 Q 100 241 110 237" fill="none" stroke={coreColor} strokeWidth="1.6" opacity="0.85" />
                {/* Palm emitter glow */}
                <ellipse cx="99" cy="249" rx="6" ry="2.8" fill={coreColor} opacity="0.85" filter={`url(#${uid}-glow)`} />
                <polygon points="94,251 104,251 101,264 97,264" fill={`url(#${uid}-thruster)`} opacity="0.48" />
              </g>

              {/* RIGHT FLOATING MAGNETIC ARM (waves on click!) */}
              <g className={isWaving ? 'nb-arm-wave' : ''}>
                <g transform={`translate(${gaze.x * 1.8}, ${-gaze.y * 4}) rotate(${-gaze.x * 5}, 260, 206)`}>
                  <line x1="234" y1="196" x2="248" y2="196" stroke={coreColor} strokeWidth="1.2" strokeDasharray="2 3" opacity="0.7" />
                  <line x1="234" y1="202" x2="248" y2="202" stroke={accentLavender} strokeWidth="0.9" strokeDasharray="2 3" opacity="0.5" />
                  <ellipse cx="259" cy="197" rx="14.5" ry="11.5" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.25)" strokeWidth="1" />
                  <circle cx="264" cy="195" r="2.4" fill={accentLavender} filter={`url(#${uid}-glow)`} />
                  <path
                    d="M 272 202 C 278 220, 275 242, 265 250 C 258 256, 250 250, 249 238 L 248 204 Z"
                    fill={`url(#${uid}-shell)`} stroke="rgba(255,255,255,0.2)" strokeWidth="1.1"
                  />
                  <path d="M 273 222 Q 261 226 249 222" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />
                  <path d="M 271 237 Q 260 241 250 237" fill="none" stroke={accentLavender} strokeWidth="1.6" opacity="0.85" />
                  <ellipse cx="261" cy="249" rx="6" ry="2.8" fill={accentLavender} opacity="0.85" filter={`url(#${uid}-glow)`} />
                  <polygon points="256,251 266,251 263,264 259,264" fill={`url(#${uid}-thruster)`} opacity="0.48" />
                </g>
              </g>

              {/* Lower tapered pelvic shell */}
              <path
                d="M 134 226 L 226 226 L 214 256 Q 211 262 204 262 L 156 262 Q 149 262 146 256 Z"
                fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.15)" strokeWidth="1"
              />
              {/* Main contoured armored chest shell */}
              <path
                d="M 132 178 Q 180 165 228 178 Q 239 184 237 203 L 229 239 Q 225 251 208 253 L 152 253 Q 135 251 131 239 L 123 203 Q 121 184 132 178 Z"
                fill={`url(#${uid}-torso)`}
                stroke={`url(#${uid}-rim)`}
                strokeWidth="1.8"
              />
              {/* Recessed chest seam bevel */}
              <path
                d="M 140 185 Q 180 176 220 185 L 215 233 Q 180 244 145 233 Z"
                fill="none" stroke="rgba(255,255,255,0.11)" strokeWidth="1"
              />
              {/* Side Cooling Rib Vents */}
              <g opacity="0.82">
                <line x1="129" y1="205" x2="139" y2="207" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="131" y1="213" x2="141" y2="215" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="133" y1="221" x2="142" y2="222" stroke={coreColor} strokeWidth="1.4" strokeLinecap="round" opacity="0.72" />
                <line x1="231" y1="205" x2="221" y2="207" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="229" y1="213" x2="219" y2="215" stroke="#06080D" strokeWidth="2.4" strokeLinecap="round" />
                <line x1="227" y1="221" x2="218" y2="222" stroke={accentLavender} strokeWidth="1.4" strokeLinecap="round" opacity="0.72" />
              </g>
              {/* Micro Hex Fasteners */}
              <circle cx="145" cy="189" r="1.4" fill="#6B7280" />
              <circle cx="215" cy="189" r="1.4" fill="#6B7280" />
              <circle cx="151" cy="243" r="1.3" fill="#4B5563" />
              <circle cx="209" cy="243" r="1.3" fill="#4B5563" />

              {/* LIVE CHEST ECG / NEURAL WAVEFORM MICRO-OLED STRIP */}
              <g>
                <rect x="155" y="179" width="50" height="10" rx="5" fill="#06080D" stroke="rgba(255,255,255,0.14)" strokeWidth="0.8" />
                <path
                  d="M 159 184 L 168 184 L 171 180.5 L 174 187.5 L 177 182 L 180 184 L 189 184 L 192 181 L 195 186.5 L 198 184 L 201 184"
                  fill="none"
                  stroke={isListening ? accentCoral : coreColor}
                  strokeWidth="1.35"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={ecgFast ? 'nb-ecg-fast' : 'nb-ecg-line'}
                  filter={`url(#${uid}-glow)`}
                />
              </g>

              {/* === GYROSCOPIC ARC-REACTOR HEART CORE === */}
              <g transform="translate(180, 217)">
                <circle cx="0" cy="0" r="24.5" fill="#080A10" stroke={`url(#${uid}-metal)`} strokeWidth="3.2" />
                <circle cx="0" cy="0" r="21.5" fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="0.8" />
                <circle cx="0" cy="0" r="19.5" fill={`url(#${uid}-reactor)`} opacity="0.88" />
                <g className={isAnalyzing ? 'nb-spin-fast' : 'nb-spin-slow'}>
                  <circle cx="0" cy="0" r="17" fill="none" stroke={coreColor} strokeWidth="2.6" strokeDasharray="6 4.4" opacity="0.95" />
                </g>
                <g className="nb-spin-rev">
                  <circle cx="0" cy="0" r="12" fill="none" stroke={accentLavender} strokeWidth="1.4" strokeDasharray="9 7" opacity="0.88" />
                </g>
                <circle cx="0" cy="0" r="7.8" fill={coreColor} filter={`url(#${uid}-glow)`} />
                <circle cx="0" cy="0" r="4.3" fill="#FFFFFF" opacity="0.98" />
                <circle cx="-2" cy="-2" r="1.4" fill="#FFFFFF" />
              </g>
            </g>

            {/* === ARTICULATED HYDRAULIC NECK GIMBAL === */}
            <g transform={`translate(${(headShiftX + bodyShiftX) * 0.5}, ${bodyShiftY})`}>
              <rect x="163" y="152" width="34" height="26" rx="6" fill="#0A0D13" stroke="rgba(255,255,255,0.13)" strokeWidth="0.9" />
              <line x1="164" y1="159" x2="196" y2="159" stroke="#3B4254" strokeWidth="2" />
              <line x1="164" y1="165" x2="196" y2="165" stroke="#1E2433" strokeWidth="2" />
              <line x1="164" y1="171" x2="196" y2="171" stroke="#3B4254" strokeWidth="2" />
              <line x1="180" y1="153" x2="180" y2="177" stroke={coreColor} strokeWidth="1.9" opacity="0.78" />
              <line x1="168" y1="154" x2="162" y2="176" stroke="#525B73" strokeWidth="2.3" strokeLinecap="round" />
              <line x1="192" y1="154" x2="198" y2="176" stroke="#525B73" strokeWidth="2.3" strokeLinecap="round" />
            </g>

            {/* === SCULPTED HEAD ASSEMBLY (Autonomous idle curiosity tilt!) === */}
            <g className={isHovered || isWaving ? '' : 'nb-head-curious'}>
              <g transform={`translate(${headShiftX}, ${headShiftY}) rotate(${gaze.x * 4.2}, 180, 114)`}>

                {/* Top Dual-Fin Telemetry Antenna Array */}
                <g>
                  {(isListening || isAnalyzing) && (
                    <circle cx="180" cy="24" r="11" fill="none" stroke={coreColor} strokeWidth="1.3" className="nb-ripple-out" />
                  )}
                  <path d="M 164 56 L 155 37 L 162 36 L 171 55 Z" fill="#2A3142" stroke="rgba(255,255,255,0.2)" strokeWidth="0.7" />
                  <path d="M 196 56 L 205 37 L 198 36 L 189 55 Z" fill="#2A3142" stroke="rgba(255,255,255,0.2)" strokeWidth="0.7" />
                  <rect x="176.5" y="34" width="7" height="22" rx="3" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.22)" strokeWidth="0.8" />
                  <line x1="180" y1="36" x2="180" y2="52" stroke={coreColor} strokeWidth="1.3" opacity="0.8" />
                  <g className="nb-beacon">
                    <circle cx="180" cy="25.5" r="8.5" fill={accentLavender} opacity="0.32" filter={`url(#${uid}-softglow)`} />
                    <circle cx="180" cy="25.5" r="5.2" fill={coreColor} stroke="#FFFFFF" strokeWidth="1" />
                    <circle cx="178.4" cy="23.8" r="1.6" fill="#FFFFFF" opacity="0.98" />
                  </g>
                </g>

                {/* Left Precision Ear-Transducer Pod */}
                <g>
                  <rect x="85" y="88" width="16" height="44" rx="7" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                  <rect x="78" y="96" width="9" height="28" rx="4" fill="#131720" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
                  <rect x="81" y="100" width="3" height="20" rx="1.5" fill={coreColor} filter={`url(#${uid}-glow)`} />
                  {[97, 103, 109, 115, 121].map((y) => (
                    <line key={y} x1="91" y1={y} x2="96" y2={y} stroke="#090C12" strokeWidth="1.6" />
                  ))}
                </g>

                {/* Right Precision Ear-Transducer Pod */}
                <g>
                  <rect x="259" y="88" width="16" height="44" rx="7" fill={`url(#${uid}-metal)`} stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
                  <rect x="273" y="96" width="9" height="28" rx="4" fill="#131720" stroke="rgba(255,255,255,0.16)" strokeWidth="0.8" />
                  <rect x="276" y="100" width="3" height="20" rx="1.5" fill={accentLavender} filter={`url(#${uid}-glow)`} />
                  {[97, 103, 109, 115, 121].map((y) => (
                    <line key={y} x1="264" y1={y} x2="269" y2={y} stroke="#090C12" strokeWidth="1.6" />
                  ))}
                </g>

                {/* Main Chamfered Titanium Helmet Outer Shell */}
                <rect
                  x="100" y="54" width="160" height="106" rx="42"
                  fill={`url(#${uid}-shell)`}
                  stroke={`url(#${uid}-rim)`}
                  strokeWidth="2.1"
                />
                {/* Crown Armor Ridge & Sequential Micro Brow LEDs */}
                <path d="M 142 56 Q 180 51 218 56 L 214 66 Q 180 62 146 66 Z" fill="#FFFFFF" opacity="0.07" />
                <g>
                  {[160, 170, 180, 190, 200].map((lx, idx) => (
                    <circle
                      key={lx}
                      cx={lx}
                      cy="62"
                      r={idx === 2 ? 1.8 : 1.3}
                      fill={idx % 2 === 0 ? coreColor : accentLavender}
                      className={isAnalyzing ? 'nb-brow-led' : ''}
                      style={{
                        opacity: isAnalyzing ? 1 : idx === 2 ? 0.9 : 0.45,
                        animationDelay: `${idx * 0.16}s`
                      }}
                    />
                  ))}
                </g>
                {/* Chin bevel */}
                <path d="M 144 156 Q 180 162 216 156" fill="none" stroke={coreColor} strokeWidth="1.3" opacity="0.52" />
                {/* Side helmet micro-screws */}
                <circle cx="111" cy="84" r="1.4" fill="#6B7280" />
                <circle cx="249" cy="84" r="1.4" fill="#6B7280" />
                <circle cx="111" cy="136" r="1.4" fill="#6B7280" />
                <circle cx="249" cy="136" r="1.4" fill="#6B7280" />

                {/* Outer Visor Metallic Bezel */}
                <rect
                  x="116" y="70" width="128" height="80" rx="27"
                  fill="#07090F" stroke="rgba(255,255,255,0.2)" strokeWidth="1.4"
                />

                {/* DEEP CURVED OBSIDIAN OLED VISOR */}
                <g clipPath={`url(#${uid}-visor-clip)`}>
                  <rect x="122" y="76" width="116" height="68" rx="22" fill={`url(#${uid}-visor)`} />
                  <rect x="122" y="76" width="116" height="68" fill={`url(#${uid}-oled)`} />
                  <ellipse
                    cx={180 + eyeShiftX * 0.5} cy={107 + eyeShiftY * 0.4}
                    rx="50" ry="27"
                    fill={coreColor} opacity={isAnalyzing ? 0.22 : 0.13}
                  />

                  {/* Expressive Aperture-Iris Eyes */}
                  <g transform={`translate(${eyeShiftX}, ${eyeShiftY})`}>
                    {renderEye(155, 104, 'L')}
                    {renderEye(205, 104, 'R')}
                  </g>

                  {/* Lower Visor: Smile / 11-Bar OLED Voice Spectrum */}
                  {isListening ? (
                    <g transform="translate(148, 130)">
                      {Array.from({ length: barCount }).map((_, i) => {
                        const h = 4 + Math.sin((i / (barCount - 1)) * Math.PI) * 9;
                        return (
                          <rect
                            key={i}
                            x={i * 5.8} y={-h / 2} width="3.2" height={h} rx="1.6"
                            fill={i % 2 === 0 ? coreColor : accentLavender}
                            className="nb-eq-bar"
                            style={{ animation: `nb-eq ${0.42 + (i % 4) * 0.11}s ease-in-out ${i * 0.06}s infinite` }}
                          />
                        );
                      })}
                    </g>
                  ) : isWaving || expression === 'happy' ? (
                    <path
                      d="M 167 128 Q 180 138 193 128"
                      fill="none" stroke={coreColor} strokeWidth="2.5" strokeLinecap="round"
                      filter={`url(#${uid}-glow)`}
                    />
                  ) : expression === 'soft' ? (
                    <path
                      d="M 171 132 Q 180 128 189 132"
                      fill="none" stroke={coreColor} strokeWidth="1.8" strokeLinecap="round" opacity="0.62"
                    />
                  ) : (
                    <path
                      d="M 167 130 Q 180 134.5 193 130"
                      fill="none" stroke={coreColor} strokeWidth="1.9" strokeLinecap="round" opacity="0.64"
                    />
                  )}

                  {isAnalyzing && (
                    <g className="nb-scan-sweep">
                      <rect x="122" y="108" width="116" height="3.5" fill={coreColor} opacity="0.9" filter={`url(#${uid}-glow)`} />
                      <rect x="122" y="100" width="116" height="10" fill={accentBlue} opacity="0.16" />
                    </g>
                  )}

                  <g opacity={isAnalyzing || isHovered ? 0.78 : 0.25} stroke={coreColor} strokeWidth="1" fill="none">
                    <path d="M 130 89 L 130 84 L 136 84" />
                    <path d="M 230 89 L 230 84 L 224 84" />
                    <path d="M 130 131 L 130 136 L 136 136" />
                    <path d="M 230 131 L 230 136 L 224 136" />
                  </g>

                  <path d="M 122 76 L 198 76 Q 160 108 122 124 Z" fill={`url(#${uid}-glass-glint)`} pointerEvents="none" />
                  <path d="M 142 80 Q 180 76 218 80" fill="none" stroke="#FFFFFF" strokeWidth="1" opacity="0.34" strokeLinecap="round" />
                </g>
              </g>
            </g>
          </svg>
        </div>

        {/* Subtle Hover Hint */}
        <div
          className={`absolute bottom-1 px-2.5 py-0.5 rounded-full bg-[#1E1F20]/90 border border-white/[0.1] text-[9.5px] font-mono tracking-wider text-[#C4C7C5] transition-all duration-200 pointer-events-none ${
            isHovered && !bubbleText ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-1'
          }`}
        >
          CLICK TO SAY HI • GAZE ACTIVE
        </div>
      </div>

      {/* CLEAN MATERIAL YOU TELEMETRY CAPSULE */}
      <div className="w-full flex flex-col items-center gap-2 z-10 -mt-1">
        <div
          className="relative overflow-hidden flex items-center gap-2.5 px-4 py-1.5 rounded-full border bg-[#1E1F20]/92 backdrop-blur-md shadow-xl transition-all duration-300"
          style={{
            borderColor: `${coreColor}45`,
            boxShadow: `0 8px 28px rgba(0,0,0,0.55), 0 0 18px ${coreColor}1E`
          }}
        >
          <span className="relative flex h-2 w-2">
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-70"
              style={{ backgroundColor: isListening ? accentCoral : coreColor }}
            />
            <span
              className="relative inline-flex rounded-full h-2 w-2"
              style={{ backgroundColor: isListening ? accentCoral : coreColor }}
            />
          </span>

          <Sparkles className="w-3 h-3 shrink-0" style={{ color: coreColor }} />

          <span className="text-[11.5px] font-medium text-[#E3E3E3] tracking-tight whitespace-nowrap">
            NeuroBot <span className="text-[#8E918F]">MK-V</span> · {currentTheme?.label || emotionName}
          </span>

          <span
            className="text-[10px] font-mono-num px-1.5 py-0.5 rounded-full bg-[#131314] border border-white/[0.08] font-semibold"
            style={{ color: coreColor }}
          >
            {confNum.toFixed(0)}%
          </span>

          <span
            className="absolute bottom-0 left-0 h-[1.5px] transition-all duration-700"
            style={{
              width: `${confNum}%`,
              background: `linear-gradient(90deg, ${accentBlue}, ${accentLavender}, ${coreColor})`
            }}
          />
        </div>

        <div className="flex items-center gap-2 text-[10px] font-mono tracking-[0.12em] text-[#8E918F]">
          <Radio className="w-3 h-3" style={{ color: isAnalyzing || isListening ? accentCoral : coreColor }} />
          <span>{stateLabel}</span>
          <span className="text-[#5F6368]">•</span>
          <span className="flex items-center gap-1">
            <ShieldCheck className="w-3 h-3 text-[#6DD58C]" />
            <span>XAI READY</span>
          </span>
        </div>

        {hasDecisionReady && (
          <button
            onClick={onOpenDecisionModal}
            className="hover-glint mt-1 flex items-center justify-center gap-2 px-4 py-2 rounded-full text-[11.5px] font-medium text-[#041E49] shadow-lg"
            style={{
              background: `linear-gradient(135deg, #C2E7FF 0%, ${coreColor} 55%, #D7AEFB 100%)`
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
