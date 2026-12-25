import { useState, useEffect } from 'react';

/**
 * Pointer-driven 3D tilt + luminous spotlight tracking for .morph-card elements.
 * Uses CSS variables (--mx, --my, --rx, --ry) for zero React re-renders at 60fps.
 */
export function handleMorphTilt(e, maxTilt = 6) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const px = x / rect.width;
  const py = y / rect.height;
  el.style.setProperty('--mx', `${x}px`);
  el.style.setProperty('--my', `${y}px`);
  el.style.setProperty('--ry', `${((px - 0.5) * 2 * maxTilt).toFixed(2)}deg`);
  el.style.setProperty('--rx', `${(-(py - 0.5) * 2 * maxTilt).toFixed(2)}deg`);
}

export function resetMorphTilt(e) {
  const el = e.currentTarget;
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
}

/**
 * Tracks scroll percentage (0-100) for any scrollable container ref.
 */
export function useScrollProgress(scrollRef, depKey = '') {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = scrollRef?.current;
    if (!el) return;
    const onScroll = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 4) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (el.scrollTop / max) * 100)));
    };
    onScroll();
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, [scrollRef, depKey]);

  return progress;
}

/**
 * Smooth IntersectionObserver scroll-reveal engine for .scroll-reveal children.
 */
export function useScrollReveal(containerRef, active = true) {
  useEffect(() => {
    if (!active) return;
    const root = containerRef?.current;
    if (!root) return;
    const items = root.querySelectorAll('.scroll-reveal');
    if (!items.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { root, threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    items.forEach((el) => io.observe(el));
    // Guarantee above-the-fold items never stay hidden
    const safetyTimer = setTimeout(() => {
      items.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.top < window.innerHeight + 120) el.classList.add('is-visible');
      });
    }, 180);

    return () => {
      io.disconnect();
      clearTimeout(safetyTimer);
    };
  }, [containerRef, active]);
}

