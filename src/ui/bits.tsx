import { motion } from 'motion/react';
import type { ReactNode } from 'react';

export function MatchPill({ score, small = false }: { score: number; small?: boolean }) {
  if (small) return <span className="font-bold tabular-nums text-forest">{score}%<span className="sr-only"> match</span></span>;
  return <span className="inline-flex h-7 items-center rounded-full bg-forest px-3 text-[13px] font-bold tabular-nums text-on">{score}% match</span>;
}

export function Chip({ children, active = false, onClick, tone = 'default' }: { children: ReactNode; active?: boolean; onClick?: () => void; tone?: 'default' | 'chilli' | 'forest' }) {
  const base = 'inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 text-[14px] font-bold transition-colors';
  const on = tone === 'chilli' ? 'bg-forest text-on' : 'bg-[var(--solid)] text-[var(--on-solid)]';
  const Tag = onClick ? 'button' : 'span';
  return <Tag type={onClick ? 'button' : undefined} onClick={onClick} aria-pressed={onClick ? active : undefined} className={`${base} ${active ? on : 'bg-line text-ink'}`}>{children}</Tag>;
}

export function Screen({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto flex min-h-dvh w-full max-w-[460px] flex-col px-5 pb-36 pt-5 ${className}`}>{children}</div>;
}

/** Pinned bottom action area: one primary action, always in the same place. */
export function Dock({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 bg-gradient-to-t from-paper via-paper/95 to-paper/0 pt-6">
      <div className="mx-auto w-full max-w-[460px] px-5 pb-[max(16px,env(safe-area-inset-bottom))]">{children}</div>
    </div>
  );
}

export function TopBar({ onBack, title, right }: { onBack?: () => void; title?: string; right?: ReactNode }) {
  return (
    <div className="mb-4 flex min-h-11 items-center gap-2">
      {onBack && (
        <button type="button" onClick={onBack} aria-label="Back" className="grid h-10 w-10 place-items-center rounded-full bg-[var(--solid)] text-[var(--on-solid)]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
      )}
      {title && <div className="text-[13px] font-bold text-sub">{title}</div>}
      <div className="ml-auto">{right}</div>
    </div>
  );
}

export function Heat({ level }: { level: number }) {
  if (!level) return null;
  return <span role="img" aria-label={`Heat ${level} of 3`} className="inline-flex items-center gap-px">{Array.from({ length: level }, (_, i) => <img key={i} src="/emoji/hot_pepper_3d.png" alt="" width={14} height={14} />)}</span>;
}

export function Bar({ value, color = 'var(--accent)', label }: { value: number; color?: string; label: string }) {
  return (
    <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 w-full overflow-hidden rounded-full bg-line">
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
    </div>
  );
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
