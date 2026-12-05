import { motion } from 'motion/react';
import type { BaoMood } from './Bao.tsx';

export const STEPS = ['Joined', 'Picked', 'Ordered', 'Rated'] as const;

/** Bao's face on a dark disc: the app mark in the header. */
export function BaoDisc({ size = 38 }: { size?: number }) {
  return (
    <div aria-hidden="true" className="grid shrink-0 place-items-center rounded-full bg-[var(--disc)]" style={{ width: size, height: size }}>
      <svg width={size * 0.63} height={size * 0.63} viewBox="0 0 24 24" fill="none">
        <circle cx="7" cy="7.5" r="3" fill="#f6f0e8" /><circle cx="17" cy="7.5" r="3" fill="#f6f0e8" />
        <ellipse cx="12" cy="13" rx="7.5" ry="6.5" fill="#f6f0e8" />
        <circle cx="9.2" cy="12" r="1.2" fill="#1f1b16" /><circle cx="14.8" cy="12" r="1.2" fill="#1f1b16" />
        <ellipse cx="12" cy="14.8" rx="1.8" ry="1.2" fill="#f0a8c0" />
      </svg>
    </div>
  );
}

/** Table header for the whole visit: who and where, Bao's line, and a shortcut to the order. */
export function BaoBar({ line, title, eyebrow, offline, onOrder }: { step?: number; mood?: BaoMood; line: string; title: string; eyebrow: string; offline?: boolean; onOrder?: () => void }) {
  return (
    <header className="mb-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <BaoDisc />
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="eyebrow">{eyebrow}</span>
              {offline && <span role="status" className="rounded-full bg-saffron-soft px-2 py-0.5 text-[11px] font-bold">Reconnecting…</span>}
            </div>
            <div className="truncate text-[23px] font-bold leading-[27px] tracking-[-0.7px]">{title}</div>
          </div>
        </div>
        {onOrder && (
          <button type="button" aria-label="View order" onClick={onOrder} className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--chevron-bg)] text-[var(--chevron-ink)] transition-transform hover:translate-x-[3px]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="9 6 15 12 9 18" /></svg>
          </button>
        )}
      </div>
      <motion.p key={line} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-1.5 text-[14px] leading-[18px] text-sub" aria-live="polite">{line}</motion.p>
    </header>
  );
}
