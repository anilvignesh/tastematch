import { motion } from 'motion/react';
import { Bao, type BaoMood } from './Bao.tsx';

export const STEPS = ['Joined', 'Picked', 'Ordered', 'Rated'] as const;

/** Bao lives in the header for the whole visit. His tummy fills as the table moves from joined to rated. */
export function BaoBar({ step, mood, line, title, eyebrow, offline }: { step: number; mood: BaoMood; line: string; title: string; eyebrow: string; offline?: boolean }) {
  return (
    <header className="mb-2">
      <div className="flex items-center gap-3">
        <div className="-my-1 shrink-0"><Bao mood={mood} tummy={(step + 1) / STEPS.length} size={54} /></div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="eyebrow">{eyebrow}</span>
            {offline && <span role="status" className="rounded-full bg-saffron-soft px-2 py-0.5 text-[11px] font-semibold">Reconnecting…</span>}
          </div>
          <div className="truncate font-display text-[18px] leading-tight">{title}</div>
          <motion.p key={line} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="truncate text-[13px] text-sub" aria-live="polite">{line}</motion.p>
        </div>
      </div>
    </header>
  );
}
