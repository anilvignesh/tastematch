import { motion } from 'motion/react';
import { useEffect } from 'react';
import { say, setVoice, useVoice } from '../lib/voice.ts';
import { Bao, type BaoMood } from './Bao.tsx';

export const STEPS = ['Joined', 'Picked', 'Ordered', 'Rated'] as const;

/** Bao lives in the header for the whole visit. His tummy and the 4 steps show progress at a glance. */
export function BaoBar({ step, mood, line, title, eyebrow, offline }: { step: number; mood: BaoMood; line: string; title: string; eyebrow: string; offline?: boolean }) {
  const voice = useVoice();
  useEffect(() => { say(line); }, [line, voice.on, voice.status]);
  return (
    <header className="mb-3">
      <div className="flex items-center gap-3">
        <div className="-my-1 shrink-0"><Bao mood={mood} tummy={(step + 1) / STEPS.length} size={54} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="eyebrow">{eyebrow}</span>
            {offline && <span role="status" className="rounded-full bg-saffron-soft px-2 py-0.5 text-[11px] font-semibold">Reconnecting…</span>}
          </div>
          <div className="truncate font-display text-[20px] leading-tight">{title}</div>
          <motion.p key={line + voice.status} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="truncate text-[13px] text-sub" aria-live="polite">{line}</motion.p>
        </div>
        <button type="button" onClick={() => setVoice(!voice.on)} aria-pressed={voice.on} aria-label={voice.on ? 'Mute Bao' : 'Let Bao talk'}
          className={`relative grid h-11 w-11 shrink-0 place-items-center rounded-full border ${voice.on ? 'border-forest bg-forest text-card' : 'border-line bg-card text-ink'}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M11 5 6 9H3v6h3l5 4z" />{voice.on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /> : <path d="m16 9 5 6M21 9l-5 6" />}
          </svg>
          {voice.on && voice.status === 'loading' && <span className="absolute -bottom-1.5 rounded-full bg-saffron px-1 text-[10px] font-bold text-ink">{voice.pct}%</span>}
        </button>
      </div>
      <ol className="mt-2.5 grid grid-cols-4 gap-1.5" aria-label={`Step ${step + 1} of ${STEPS.length}: ${STEPS[step]}`}>
        {STEPS.map((s, i) => (
          <li key={s} className="text-center">
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <motion.div className="h-full rounded-full bg-saffron" initial={false} animate={{ width: i <= step ? '100%' : '0%' }} transition={{ type: 'spring', stiffness: 120, damping: 18, delay: i * 0.05 }} />
            </div>
            <span className={`mt-1 block text-[11px] font-semibold ${i <= step ? 'text-ink' : 'text-sub/70'}`}>{s}</span>
          </li>
        ))}
      </ol>
    </header>
  );
}
