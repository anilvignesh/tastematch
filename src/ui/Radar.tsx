import { motion } from 'motion/react';
import type { Taste } from '../../shared/types.ts';
import { AXES } from '../../shared/types.ts';

const LABELS: Record<keyof Taste, string> = { spicy: 'Spicy', sweet: 'Sweet', umami: 'Savoury', tangy: 'Tangy', smoky: 'Smoky', creamy: 'Creamy' };
export const PALETTE = ['#FFB020', '#FF4D3D', '#3DDC97', '#9B8CFF', '#4FC3F7', '#FF8FB1', '#C9B8FF', '#FFD27A'];

function points(t: Taste, r: number, c: number) {
  return AXES.map((a, i) => {
    const ang = (Math.PI * 2 * i) / AXES.length - Math.PI / 2;
    const v = 0.12 + 0.88 * t[a];
    return [c + Math.cos(ang) * r * v, c + Math.sin(ang) * r * v] as const;
  });
}
const path = (pts: readonly (readonly [number, number])[]) => `M${pts.map((p) => p.map((n) => n.toFixed(1)).join(',')).join('L')}Z`;

/** Taste DNA radar. One or more layers overlay (a table taste graph). Animates in from the centre. */
export function Radar({ layers, size = 240, labels = true, ariaLabel }: { layers: { taste: Taste; color?: string; name?: string }[]; size?: number; labels?: boolean; ariaLabel?: string }) {
  const c = size / 2, r = size / 2 - (labels ? 34 : 6);
  const desc = ariaLabel ?? layers.map((l) => `${l.name ?? 'Taste'}: ${AXES.map((a) => `${LABELS[a]} ${Math.round(l.taste[a] * 100)}`).join(', ')}`).join('. ');
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={desc}>
      {[0.33, 0.66, 1].map((k) => (
        <polygon key={k} points={AXES.map((_, i) => { const ang = (Math.PI * 2 * i) / AXES.length - Math.PI / 2; return `${c + Math.cos(ang) * r * k},${c + Math.sin(ang) * r * k}`; }).join(' ')} fill="none" stroke="#3A2E25" strokeWidth="1" />
      ))}
      {AXES.map((a, i) => {
        const ang = (Math.PI * 2 * i) / AXES.length - Math.PI / 2;
        return <line key={a} x1={c} y1={c} x2={c + Math.cos(ang) * r} y2={c + Math.sin(ang) * r} stroke="#3A2E25" />;
      })}
      {layers.map((l, i) => {
        const col = l.color ?? PALETTE[i % PALETTE.length];
        return (
          <motion.path key={(l.name ?? '') + i} d={path(points(l.taste, r, c))} fill={col} fillOpacity={layers.length > 1 ? 0.14 : 0.2} stroke={col} strokeWidth={2.2} strokeLinejoin="round"
            initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 90, damping: 14, delay: i * 0.12 }} style={{ originX: `${c}px`, originY: `${c}px` }} />
        );
      })}
      {labels && AXES.map((a, i) => {
        const ang = (Math.PI * 2 * i) / AXES.length - Math.PI / 2;
        const x = c + Math.cos(ang) * (r + 18), y = c + Math.sin(ang) * (r + 18);
        return <text key={a} x={x} y={y} textAnchor="middle" dominantBaseline="middle" fontSize="12" fontWeight="600" fill="#BFAF9A">{LABELS[a]}</text>;
      })}
    </svg>
  );
}
