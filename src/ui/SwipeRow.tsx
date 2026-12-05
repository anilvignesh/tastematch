import { animate, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { buzz } from '../lib/feedback.ts';

const HINT_KEY = 'tastematch-swipe-hint';
const THRESHOLD = 84;

/**
 * A row you can tap to open, or swipe right to quick-add. A visible + button does the same, because gestures are hidden.
 * The first row on a phone shows a one-time nudge.
 */
export function SwipeRow({ children, onOpen, onAdd, addLabel, disabled = false, hint = false, className = '' }: { children: ReactNode; onOpen: () => void; onAdd: () => void; addLabel: string; disabled?: boolean; hint?: boolean; className?: string }) {
  const x = useMotionValue(0);
  const dragged = useRef(false);
  const [armed, setArmed] = useState(false);
  const [showHint, setShowHint] = useState(() => hint && !disabled && typeof localStorage !== 'undefined' && !localStorage.getItem(HINT_KEY));
  const reveal = useTransform(x, [0, THRESHOLD], [0, 1]);
  const scale = useTransform(x, [0, THRESHOLD], [0.6, 1]);
  useEffect(() => { if (!showHint) return; const t = setTimeout(() => setShowHint(false), 6000); return () => clearTimeout(t); }, [showHint]);
  const done = () => { if (showHint) { localStorage.setItem(HINT_KEY, '1'); setShowHint(false); } };
  const add = () => { buzz('success'); onAdd(); done(); };

  return (
    <div className={`relative overflow-hidden rounded-[20px] ${className}`}>
      {!disabled && (
        <motion.div aria-hidden="true" style={{ opacity: reveal }} className={`absolute inset-0 flex items-center gap-2 pl-5 font-bold text-on ${armed ? 'bg-forest' : 'bg-forest/80'}`}>
          <motion.svg style={{ scale }} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></motion.svg>
          Add
        </motion.div>
      )}
      <motion.div
        drag={disabled ? false : 'x'} dragDirectionLock dragConstraints={{ left: 0, right: 0 }} dragElastic={{ left: 0, right: 0.55 }} style={{ x }}
        onDragStart={() => { dragged.current = true; }}
        onDrag={(_, i) => { const on = i.offset.x > THRESHOLD; if (on !== armed) { setArmed(on); if (on) buzz(); } }}
        onDragEnd={(_, i) => { if (i.offset.x > THRESHOLD) add(); setArmed(false); setTimeout(() => { dragged.current = false; }, 50); }}
        animate={showHint ? { x: [0, 46, 0] } : undefined} transition={showHint ? { delay: 0.8, duration: 1.1, ease: 'easeInOut' } : undefined}
        onAnimationComplete={() => { if (showHint) animate(x, 0); }}
        className="relative flex items-center gap-1 bg-card"
      >
        <button type="button" onClick={() => { if (!dragged.current) onOpen(); }} className="flex min-w-0 flex-1 items-center gap-3 p-2.5 text-left">{children}</button>
        {!disabled && (
          <button type="button" aria-label={addLabel} onClick={add} className="mr-1.5 grid h-11 w-11 shrink-0 place-items-center active:scale-90"><span className="grid h-8 w-8 place-items-center rounded-full bg-forest text-on">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg></span>
          </button>
        )}
      </motion.div>
      {showHint && <div className="pointer-events-none absolute right-16 top-1/2 -translate-y-1/2 rounded-full bg-[var(--solid)] px-2.5 py-1 text-[11px] font-bold text-[var(--on-solid)]">Swipe right to add</div>}
    </div>
  );
}
