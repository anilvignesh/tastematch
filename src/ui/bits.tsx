import { motion } from 'motion/react';
import type { ReactNode } from 'react';

export function MatchPill({ score, small = false }: { score: number; small?: boolean }) {
  const tone = score >= 75 ? 'bg-forest text-card' : score >= 55 ? 'bg-saffron-soft text-ink' : 'border border-line bg-card text-ink';
  return <span className={`inline-flex items-center rounded-full font-semibold tabular-nums ${tone} ${small ? 'px-2 py-0.5 text-[12px]' : 'px-2.5 py-1 text-[13px]'}`}>{score}% match</span>;
}

export function Chip({ children, active = false, onClick, tone = 'default' }: { children: ReactNode; active?: boolean; onClick?: () => void; tone?: 'default' | 'chilli' | 'forest' }) {
  const base = 'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[14px] font-medium transition-colors';
  const on = tone === 'chilli' ? 'border-chilli bg-chilli text-card' : 'border-forest bg-forest text-card';
  const Tag = onClick ? 'button' : 'span';
  return <Tag type={onClick ? 'button' : undefined} onClick={onClick} aria-pressed={onClick ? active : undefined} className={`${base} ${active ? on : 'border-line bg-card text-ink'}`}>{children}</Tag>;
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
        <button type="button" onClick={onBack} aria-label="Back" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-card">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
        </button>
      )}
      {title && <div className="text-[15px] font-semibold text-sub">{title}</div>}
      <div className="ml-auto">{right}</div>
    </div>
  );
}

export function Heat({ level }: { level: number }) {
  if (!level) return null;
  return <span role="img" aria-label={`Heat ${level} of 3`} className="inline-flex items-center rounded-full bg-paper/70 px-1.5 py-0.5 backdrop-blur">{Array.from({ length: level }, (_, i) => <img key={i} src="/emoji/hot_pepper_3d.png" alt="" width={18} height={18} className="-mx-0.5" />)}</span>;
}

export function Bar({ value, color = '#FFB020', label }: { value: number; color?: string; label: string }) {
  return (
    <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100} className="h-2.5 w-full overflow-hidden rounded-full bg-line">
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.max(0, Math.min(100, value))}%` }} transition={{ type: 'spring', stiffness: 80, damping: 16 }} />
    </div>
  );
}

export const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
