/**
 * Centralized API & WebSocket URL helper.
 * - Local development (VITE_API_BASE_URL unset): uses relative paths so Vite proxy handles /api & /ws.
 * - Production (Vercel): set VITE_API_BASE_URL=https://your-backend.onrender.com (no trailing slash).
 */
const rawApiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
const rawWsBase = (import.meta.env.VITE_WS_BASE_URL || '').trim().replace(/\/+$/, '');

export const API_BASE_URL = rawApiBase;

export function apiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return rawApiBase ? `${rawApiBase}${normalized}` : normalized;
}

export function wsUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (rawWsBase) {
    return `${rawWsBase}${normalized}`;
  }
  if (rawApiBase) {
    const wsOrigin = rawApiBase.replace(/^https:\/\//i, 'wss://').replace(/^http:\/\//i, 'ws://');
    return `${wsOrigin}${normalized}`;
  }
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}${normalized}`;
}
