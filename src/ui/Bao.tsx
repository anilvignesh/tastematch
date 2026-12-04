import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';

export type BaoMood = 'idle' | 'listening' | 'thinking' | 'happy' | 'hungry' | 'eating';

/**
 * Bao the red panda guide. SVG + motion, one component with a mood and a tummy level (0 to 1).
 * Swap the body for a Rive state machine later without changing callers.
 */
export function Bao({ mood = 'idle', tummy = 0, size = 96, label = 'Bao' }: { mood?: BaoMood; tummy?: number; size?: number; label?: string }) {
  const reduce = useReducedMotion();
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    if (reduce) return;
    const id = setInterval(() => { setBlink(true); setTimeout(() => setBlink(false), 140); }, 3200 + Math.random() * 1500);
    return () => clearInterval(id);
  }, [reduce]);

  const bob = reduce ? {} : mood === 'happy' ? { y: [0, -8, 0] } : mood === 'thinking' ? { rotate: [-3, 3, -3] } : { y: [0, -2, 0] };
  const dur = mood === 'happy' ? 0.6 : mood === 'thinking' ? 1.6 : 2.6;
  const eyesClosed = blink || mood === 'eating' || mood === 'happy';
  const fill = Math.max(0, Math.min(1, tummy));

  return (
    <motion.svg role="img" aria-label={label} width={size} height={size} viewBox="0 0 120 120" animate={bob} transition={{ duration: dur, repeat: Infinity, ease: 'easeInOut' }} style={{ overflow: 'visible' }}>
      {/* tail */}
      <motion.g animate={reduce ? {} : { rotate: [-8, 8, -8] }} transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }} style={{ originX: '88px', originY: '96px' }}>
        <path d="M86 96c18 2 28-8 26-22-1-6-7-6-8 0-2 9-9 13-20 12z" fill="#C8432B" />
        <path d="M104 80c2 3 2 7 0 10M96 88c3 2 6 1 8-1" stroke="#7A2616" strokeWidth="3" fill="none" strokeLinecap="round" />
      </motion.g>
      {/* body + tummy */}
      <ellipse cx="60" cy="90" rx="30" ry="24" fill="#C8432B" />
      <clipPath id="tummy"><ellipse cx="60" cy="94" rx="18" ry="15" /></clipPath>
      <ellipse cx="60" cy="94" rx="18" ry="15" fill="#F2D9B6" />
      <motion.rect clipPath="url(#tummy)" x="40" width="40" fill="#E9A23B" initial={false} animate={{ y: 109 - 30 * fill, height: 30 * fill }} transition={{ type: 'spring', stiffness: 120, damping: 14 }} />
      {/* paws */}
      <ellipse cx="44" cy="110" rx="9" ry="6" fill="#3A1E14" />
      <ellipse cx="76" cy="110" rx="9" ry="6" fill="#3A1E14" />
      {/* ears */}
      <motion.g animate={mood === 'listening' && !reduce ? { rotate: [0, -12, 0] } : {}} transition={{ duration: 0.8, repeat: Infinity }} style={{ originX: '30px', originY: '30px' }}>
        <path d="M22 34 30 12l16 14z" fill="#C8432B" /><path d="M28 28l3-9 7 7z" fill="#FBF8F1" />
      </motion.g>
      <motion.g animate={mood === 'listening' && !reduce ? { rotate: [0, 12, 0] } : {}} transition={{ duration: 0.8, repeat: Infinity, delay: 0.2 }} style={{ originX: '90px', originY: '30px' }}>
        <path d="M98 34 90 12 74 26z" fill="#C8432B" /><path d="M92 28l-3-9-7 7z" fill="#FBF8F1" />
      </motion.g>
      {/* head */}
      <ellipse cx="60" cy="46" rx="36" ry="30" fill="#C8432B" />
      <path d="M30 52c4-14 14-16 22-12-4 8-6 16-4 24-9 0-15-4-18-12zM90 52c-4-14-14-16-22-12 4 8 6 16 4 24 9 0 15-4 18-12z" fill="#FBF8F1" />
      <ellipse cx="60" cy="60" rx="16" ry="12" fill="#FBF8F1" />
      {/* eyes */}
      {eyesClosed ? (
        <g stroke="#1B1A17" strokeWidth="3.2" strokeLinecap="round" fill="none">
          <path d={mood === 'happy' ? 'M40 47q6-6 12 0' : 'M40 48h12'} /><path d={mood === 'happy' ? 'M68 47q6-6 12 0' : 'M68 48h12'} />
        </g>
      ) : (
        <g fill="#1B1A17">
          <ellipse cx="46" cy="48" rx="5" ry={mood === 'hungry' ? 6.5 : 5.5} /><ellipse cx="74" cy="48" rx="5" ry={mood === 'hungry' ? 6.5 : 5.5} />
          <circle cx="47.6" cy="46" r="1.7" fill="#fff" /><circle cx="75.6" cy="46" r="1.7" fill="#fff" />
        </g>
      )}
      {mood === 'thinking' && <path d="M38 38l14 3M82 38l-14 3" stroke="#3A1E14" strokeWidth="3" strokeLinecap="round" />}
      {/* nose + mouth */}
      <path d="M55 55h10l-5 5z" fill="#1B1A17" />
      {mood === 'eating' ? (
        <motion.ellipse cx="60" cy="66" rx="5" fill="#7A2616" animate={reduce ? { ry: 3 } : { ry: [1.5, 4, 1.5] }} transition={{ duration: 0.35, repeat: Infinity }} />
      ) : mood === 'hungry' || mood === 'listening' ? (
        <ellipse cx="60" cy="66" rx="4" ry="3.5" fill="#7A2616" />
      ) : (
        <path d="M53 63q7 7 14 0" stroke="#1B1A17" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      )}
      <circle cx="38" cy="60" r="4" fill="#F29C8A" opacity=".7" /><circle cx="82" cy="60" r="4" fill="#F29C8A" opacity=".7" />
      {mood === 'listening' && !reduce && [0, 1, 2].map((i) => (
        <motion.path key={i} d="M104 40q6 8 0 16" stroke="#1F4D3A" strokeWidth="3" fill="none" strokeLinecap="round" initial={{ opacity: 0, x: 0 }} animate={{ opacity: [0, 1, 0], x: [0, 8 + i * 4] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.3 }} />
      ))}
      {mood === 'happy' && !reduce && [0, 1, 2].map((i) => (
        <motion.text key={i} x={20 + i * 40} y="16" fontSize="12" initial={{ opacity: 0, y: 16 }} animate={{ opacity: [0, 1, 0], y: [16, 0, -8] }} transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.25 }}>✦</motion.text>
      ))}
    </motion.svg>
  );
}

/** Bao with a speech bubble. Used at the top of most screens. */
export function BaoSays({ children, mood, tummy, size = 64 }: { children: React.ReactNode; mood?: BaoMood; tummy?: number; size?: number }) {
  return (
    <div className="flex items-end gap-3">
      <div className="shrink-0"><Bao mood={mood} tummy={tummy} size={size} /></div>
      <motion.div key={String(children)} initial={{ opacity: 0, y: 6, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="relative mb-2 rounded-2xl rounded-bl-sm bg-card px-4 py-3 text-[15px] leading-snug shadow-[0_1px_0_#E3DACA,0_8px_24px_-12px_rgba(27,26,23,.25)]" aria-live="polite">
        {children}
      </motion.div>
    </div>
  );
}
