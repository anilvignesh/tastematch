import { useCallback, useEffect, useRef, useState } from 'react';

/* Browser speech recognition (Chrome, Edge, Safari). When it is missing or the mic is blocked, Bao plays a sample request so the journey still works. */
type Rec = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null; onaudiostart: (() => void) | null };
const Ctor = (): (new () => Rec) | undefined => (window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }).SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: new () => Rec }).webkitSpeechRecognition;

export const SAMPLE_WISHES = ['Something creamy, not too spicy', 'A smoky starter, really spicy', 'Light veg under 300', 'Something tangy to drink'];

export type ListenState = 'idle' | 'listening' | 'done' | 'error';

export function useListen() {
  const [state, setState] = useState<ListenState>('idle');
  const [text, setText] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [simulated, setSimulated] = useState(false);
  const rec = useRef<Rec | null>(null);
  const timers = useRef<ReturnType<typeof setInterval>[]>([]);
  const clear = () => { timers.current.forEach((t) => { clearInterval(t); clearTimeout(t); }); timers.current = []; };

  const simulate = useCallback((sample: string) => {
    setSimulated(true); setState('listening'); setText('');
    const words = sample.split(' ');
    let i = 0;
    const id = setInterval(() => {
      i++;
      setText(words.slice(0, i).join(' '));
      if (i >= words.length) { clear(); setTimeout(() => setState('done'), 350); }
    }, 260);
    timers.current.push(id);
  }, []);

  const start = useCallback((fallback: string) => {
    clear(); setText(''); setSeconds(0); setSimulated(false);
    const tick = setInterval(() => setSeconds((s) => s + 1), 1000);
    timers.current.push(tick);
    const C = Ctor();
    if (!C) { simulate(fallback); return; }
    const r = new C();
    rec.current = r;
    r.lang = 'en-IN'; r.interimResults = true; r.continuous = false;
    let got = '';
    // Some browsers expose the API but never open the mic. If audio has not started in time, fall back to the sample.
    // Allow longer while the person may still be answering the permission prompt.
    let watchdog: ReturnType<typeof setTimeout> | undefined;
    const arm = (ms: number) => {
      watchdog = setTimeout(() => { r.onend = null; r.onerror = null; r.abort(); simulate(fallback); }, ms);
      timers.current.push(watchdog as unknown as ReturnType<typeof setInterval>);
    };
    r.onaudiostart = () => { clearTimeout(watchdog); watchdog = undefined; r.onaudiostart = null; };
    const perms = (navigator as Navigator & { permissions?: Permissions }).permissions;
    // Mic already blocked: don't pretend to listen, use the sample straight away.
    if (perms) perms.query({ name: 'microphone' as PermissionName }).then((st) => {
      if (!r.onaudiostart) return;
      if (st.state === 'denied') { r.onend = null; r.onerror = null; r.abort(); simulate(fallback); return; }
      arm(st.state === 'granted' ? 3000 : 10000);
    }, () => arm(10000));
    else arm(10000);
    r.onresult = (e) => { got = Array.from(e.results).map((x) => x[0].transcript).join(' '); setText(got); };
    r.onerror = (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture' || e.error === 'network') { r.onend = null; simulate(fallback); } };
    r.onend = () => { clear(); setState(got.trim() ? 'done' : 'error'); };
    setState('listening');
    try { r.start(); } catch { simulate(fallback); }
  }, [simulate]);

  const stop = useCallback(() => { rec.current?.stop(); }, []);
  const cancel = useCallback(() => { rec.current?.abort(); rec.current = null; clear(); setState('idle'); setText(''); }, []);
  const setTyped = useCallback((t: string) => { clear(); setText(t); setSimulated(false); setState('done'); }, []);
  useEffect(() => () => { rec.current?.abort(); clear(); }, []);
  return { state, text, seconds, simulated, start, stop, cancel, setTyped, supported: typeof window !== 'undefined' && !!Ctor() };
}
