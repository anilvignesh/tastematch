import { useSyncExternalStore } from 'react';

/**
 * Bao's voice. Off by default: the Kokoro model is about 90 MB, so it downloads only after the diner turns voice on.
 * While it loads, the phone's built-in voice speaks instead.
 */
type State = { on: boolean; status: 'off' | 'loading' | 'ready' | 'fallback'; pct: number };
let state: State = { on: false, status: 'off', pct: 0 };
const subs = new Set<() => void>();
const set = (s: Partial<State>) => { state = { ...state, ...s }; subs.forEach((f) => f()); };

let worker: Worker | null = null;
let seq = 0;
let latest = 0;
let player: HTMLAudioElement | null = null;

function ensureWorker() {
  if (worker) return;
  try {
    worker = new Worker(new URL('./voice.worker.ts', import.meta.url), { type: 'module' });
  } catch { set({ status: 'fallback' }); return; }
  worker.onmessage = (e) => {
    const m = e.data;
    if (m.t === 'progress') set({ pct: m.pct });
    else if (m.t === 'ready') set({ status: 'ready', pct: 100 });
    else if (m.t === 'error') set({ status: 'fallback' });
    else if (m.t === 'audio' && m.id === latest && state.on) {
      player?.pause();
      player = new Audio(URL.createObjectURL(m.blob));
      void player.play().catch(() => {});
    }
  };
  set({ status: 'loading' });
  worker.postMessage({ t: 'load' });
}

function builtIn(text: string) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-IN'; u.rate = 1.05; u.pitch = 1.3;
  speechSynthesis.speak(u);
}

export function setVoice(on: boolean) {
  set({ on });
  if (on) ensureWorker();
  else { player?.pause(); if ('speechSynthesis' in window) speechSynthesis.cancel(); }
}

export function say(text: string) {
  if (!state.on || !text) return;
  if (state.status === 'ready' && worker) { latest = ++seq; worker.postMessage({ t: 'say', id: latest, text }); }
  else builtIn(text);
}

export const useVoice = () => useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => state);
