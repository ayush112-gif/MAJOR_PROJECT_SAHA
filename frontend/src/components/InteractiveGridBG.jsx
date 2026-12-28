import React, { useEffect, useRef } from 'react';

/**
 * Interactive architectural empty-box grid background (Render / Raycast style).
 * Renders crisp hollow square boxes across the entire background at 60fps via HTML5 Canvas.
 * Moving the cursor fills each hovered box luminous white with a crisp glowing border
 * and a smooth fading trail across adjacent/visited tiles. Clicking sends a square pulse wave.
 */
export default function InteractiveGridBG({
  cellSize = 88,
  gap = 6,
  radius = 10
}) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let cols = 0;
    let rows = 0;
    // Map of "col,row" -> intensity (0..1) for smooth silky decay with zero huge array scans
    const litCells = new Map();
    const ripples = []; // { col, row, radius, alpha }
    let rafId = null;
    let lastTime = performance.now();

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / cellSize) + 1;
      rows = Math.ceil(height / cellSize) + 1;
    };

    const lightUpCell = (c, r, value) => {
      if (c < 0 || r < 0 || c >= cols || r >= rows) return;
      const key = `${c},${r}`;
      const prev = litCells.get(key) || 0;
      if (value > prev) {
        litCells.set(key, Math.min(1, value));
      }
    };

    const onMouseMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

      const c = Math.floor(x / cellSize);
      const r = Math.floor(y / cellSize);

      // Exact box under cursor illuminates bright white!
      lightUpCell(c, r, 1.0);

      // Gentle soft wake on immediate orthogonal neighbors for silky organic feel
      lightUpCell(c + 1, r, 0.28);
      lightUpCell(c - 1, r, 0.28);
      lightUpCell(c, r + 1, 0.28);
      lightUpCell(c, r - 1, 0.28);
    };

    const onClick = (e) => {
      if (prefersReduced) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;
      ripples.push({
        col: Math.floor(x / cellSize),
        row: Math.floor(y / cellSize),
        radius: 0.4,
        alpha: 0.85
      });
    };

    const drawRoundRect = (x, y, w, h, r) => {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.lineTo(x + w - r, y);
      ctx.quadraticCurveTo(x + w, y, x + w, y + r);
      ctx.lineTo(x + w, y + h - r);
      ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      ctx.lineTo(x + r, y + h);
      ctx.quadraticCurveTo(x, y + h, x, y + h - r);
      ctx.lineTo(x, y + r);
      ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.closePath();
    };

    const draw = (now) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      const inner = cellSize - gap;
      const halfGap = gap / 2;

      // 1. Draw subtle empty architectural grid boxes across entire background
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.055)';
      ctx.beginPath();
      for (let r = 0; r < rows; r++) {
        const y = r * cellSize + halfGap;
        for (let c = 0; c < cols; c++) {
          const x = c * cellSize + halfGap;
          ctx.moveTo(x + radius, y);
          ctx.lineTo(x + inner - radius, y);
          ctx.quadraticCurveTo(x + inner, y, x + inner, y + radius);
          ctx.lineTo(x + inner, y + inner - radius);
          ctx.quadraticCurveTo(x + inner, y + inner, x + inner - radius, y + inner);
          ctx.lineTo(x + radius, y + inner);
          ctx.quadraticCurveTo(x, y + inner, x, y + inner - radius);
          ctx.lineTo(x, y + radius);
          ctx.quadraticCurveTo(x, y, x + radius, y);
        }
      }
      ctx.stroke();

      // 2. Advance expanding square click ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rip = ripples[i];
        rip.radius += dt * 11;
        rip.alpha -= dt * 1.15;
        if (rip.alpha <= 0.02 || rip.radius > 16) {
          ripples.splice(i, 1);
          continue;
        }
        const radCeil = Math.ceil(rip.radius);
        for (let dr = -radCeil; dr <= radCeil; dr++) {
          for (let dc = -radCeil; dc <= radCeil; dc++) {
            const dist = Math.hypot(dc, dr);
            if (Math.abs(dist - rip.radius) < 0.55) {
              lightUpCell(rip.col + dc, rip.row + dr, rip.alpha * 0.65);
            }
          }
        }
      }

      // 3. Draw active white glowing hovered boxes + smooth fading trail
      const decayRate = prefersReduced ? 3.5 : 1.35; // smooth ~0.75s white fade tail
      for (const [key, val] of litCells.entries()) {
        const nextVal = val - dt * decayRate;
        if (nextVal <= 0.015) {
          litCells.delete(key);
          continue;
        }
        litCells.set(key, nextVal);

        const sep = key.indexOf(',');
        const c = parseInt(key.slice(0, sep), 10);
        const r = parseInt(key.slice(sep + 1), 10);
        const x = c * cellSize + halfGap;
        const y = r * cellSize + halfGap;

        // Smooth easing so peak white feels bright & fade looks velvety
        const e = Math.pow(nextVal, 1.35);

        // Soft outer white halo on brightest active tiles
        if (e > 0.35) {
          ctx.save();
          ctx.shadowColor = `rgba(255, 255, 255, ${(e * 0.55).toFixed(3)})`;
          ctx.shadowBlur = 14 * e;
          drawRoundRect(x, y, inner, inner, radius);
          ctx.fillStyle = `rgba(255, 255, 255, ${(e * 0.38).toFixed(3)})`;
          ctx.fill();
          ctx.restore();
        } else {
          drawRoundRect(x, y, inner, inner, radius);
          ctx.fillStyle = `rgba(255, 255, 255, ${(e * 0.28).toFixed(3)})`;
          ctx.fill();
        }

        // Crisp bright white border rim on hovered empty box
        drawRoundRect(x, y, inner, inner, radius);
        ctx.lineWidth = e > 0.5 ? 1.4 : 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${(Math.min(0.95, 0.14 + e * 0.85)).toFixed(3)})`;
        ctx.stroke();

        // Crisp bright inner core highlight on exact cursor box
        if (e > 0.72) {
          const inset = 3;
          drawRoundRect(x + inset, y + inset, inner - inset * 2, inner - inset * 2, Math.max(2, radius - 2));
          ctx.fillStyle = `rgba(255, 255, 255, ${((e - 0.72) * 1.45).toFixed(3)})`;
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    resize();
    window.addEventListener('resize', resize);
    window.addEventListener('mousemove', onMouseMove, { passive: true });
    window.addEventListener('click', onClick, { passive: true });
    rafId = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('click', onClick);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [cellSize, gap, radius]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
    />
  );
}

