import { motion } from 'motion/react';
import { Bao, type BaoMood } from './Bao.tsx';

export const STEPS = ['Joined', 'Picked', 'Ordered', 'Rated'] as const;

/** Bao lives in the header for the whole visit. His tummy and the 4 steps show progress at a glance. */
export function BaoBar({ step, mood, line, title, eyebrow, offline }: { step: number; mood: BaoMood; line: string; title: string; eyebrow: string; offline?: boolean }) {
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
          <motion.p key={line} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="truncate text-[13px] text-sub" aria-live="polite">{line}</motion.p>
        </div>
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
