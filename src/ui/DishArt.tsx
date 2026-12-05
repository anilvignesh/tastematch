import { PHOTOS } from './photos.ts';
import type { Dish } from '../../shared/types.ts';

/** Illustrated dish (no photos, so no licence questions). Deterministic from the dish's colours and style. */
/** Photo if we have one, drawn art if not. */
export function DishArt({ dish, size = 120, className = '' }: { dish: Dish; size?: number; className?: string }) {
  const photo = PHOTOS[dish.name];
  if (photo) return <img src={photo} alt="" aria-hidden="true" width={size} height={size} loading="lazy" draggable={false} className={`shrink-0 object-cover ${size <= 64 ? 'rounded-2xl' : 'rounded-[28px]'} ${className}`} style={{ width: size, height: size }} />;
  return <DrawnDish dish={dish} size={size} className={className} />;
}

/** Full-bleed dish picture for big cards and the dish sheet. */
export function DishHero({ dish, className = '' }: { dish: Dish; className?: string }) {
  const photo = PHOTOS[dish.name];
  return (
    <div className={`overflow-hidden ${/\babsolute\b/.test(className) ? '' : 'relative'} ${className}`} style={{ background: `radial-gradient(120% 90% at 50% 30%, ${dish.art.sauce}55, #1F1814 70%)` }}>
      {photo ? <img src={photo} alt="" aria-hidden="true" draggable={false} className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 grid place-items-center"><DrawnDish dish={dish} size={180} /></div>}
      <div className="absolute inset-0 bg-gradient-to-t from-[#120E0C] via-[#120E0C]/30 to-transparent" />
    </div>
  );
}

function DrawnDish({ dish, size, className = '' }: { dish: Dish; size: number; className?: string }) {
  const { sauce, garnish, style } = dish.art;
  const id = `g${dish.id}`;
  const dots = Array.from({ length: 9 }, (_, i) => {
    const a = (i * 137.5 * Math.PI) / 180, rr = 8 + ((i * 7) % 16);
    return [60 + Math.cos(a) * rr, 60 + Math.sin(a) * rr * 0.8];
  });
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden="true">
      <defs>
        <radialGradient id={id} cx="40%" cy="35%" r="70%"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity=".12" /></radialGradient>
      </defs>
      <ellipse cx="60" cy="104" rx="44" ry="7" fill="#1B1A17" opacity=".08" />
      {style === 'glass' ? (
        <g>
          <path d="M38 22h44l-6 76a8 8 0 0 1-8 7H52a8 8 0 0 1-8-7z" fill="#FBF8F1" stroke="#E3DACA" strokeWidth="2" />
          <path d="M41 40h38l-4.6 57a6 6 0 0 1-6 5.5H51.6a6 6 0 0 1-6-5.5z" fill={sauce} />
          <path d="M41 40h38l-1 10H42z" fill="#fff" opacity=".25" />
          <circle cx="72" cy="26" r="9" fill={garnish} /><path d="M72 17v18" stroke="#fff" strokeWidth="1.5" opacity=".6" />
          <rect x="62" y="6" width="3" height="40" rx="1.5" fill="#C8432B" transform="rotate(14 63 26)" />
        </g>
      ) : style === 'bread' ? (
        <g>
          <ellipse cx="60" cy="64" rx="46" ry="36" fill="#FBF8F1" stroke="#E3DACA" strokeWidth="2" />
          <path d="M26 62c4-20 26-30 44-26 18 4 26 18 22 30-6 14-30 18-46 14-14-3-22-8-20-18z" fill={sauce} />
          {[[44, 52], [62, 46], [72, 62], [52, 68], [80, 52]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="5" ry="3" fill="#7A4A1E" opacity=".35" />)}
          {dots.slice(0, 5).map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.8" fill={garnish} />)}
          <path d="M26 62c4-20 26-30 44-26" stroke="#fff" strokeOpacity=".35" strokeWidth="3" fill="none" />
        </g>
      ) : style === 'skewer' ? (
        <g>
          <ellipse cx="60" cy="64" rx="48" ry="34" fill="#FBF8F1" stroke="#E3DACA" strokeWidth="2" />
          <path d="M18 86 102 40" stroke="#8A6A2B" strokeWidth="3" strokeLinecap="round" />
          {[0, 1, 2, 3].map((i) => <rect key={i} x={30 + i * 17} y={66 - i * 9.3} width="15" height="15" rx="4" fill={i % 2 ? garnish : sauce} transform={`rotate(-28 ${37 + i * 17} ${73 - i * 9.3})`} />)}
          <circle cx="30" cy="48" r="7" fill="#F2E6C9" /><circle cx="88" cy="80" r="6" fill="#C8432B" opacity=".8" />
        </g>
      ) : style === 'plate' ? (
        <g>
          <ellipse cx="60" cy="64" rx="50" ry="38" fill="#FBF8F1" stroke="#E3DACA" strokeWidth="2" />
          <ellipse cx="60" cy="64" rx="38" ry="28" fill="none" stroke="#E3DACA" />
          <path d="M34 66c0-14 12-24 26-24s26 10 26 24c-8 8-44 8-52 0z" fill={sauce} />
          {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i % 3 ? 2 : 3} fill={i % 2 ? garnish : '#fff'} opacity=".9" />)}
          <path d="M80 50c6-4 12-2 14 3-5 2-10 1-14-3z" fill="#3E7B3A" />
        </g>
      ) : (
        <g>
          <ellipse cx="60" cy="56" rx="46" ry="18" fill="#FBF8F1" stroke="#E3DACA" strokeWidth="2" />
          <path d="M14 56c2 26 22 42 46 42s44-16 46-42" fill="#FBF8F1" stroke="#E3DACA" strokeWidth="2" />
          <ellipse cx="60" cy="57" rx="40" ry="14" fill={sauce} />
          <ellipse cx="60" cy="57" rx="40" ry="14" fill={`url(#${id})`} />
          {dots.map(([x, y], i) => <circle key={i} cx={x} cy={52 + (y - 60) * 0.35} r={i % 3 ? 1.6 : 2.6} fill={i % 2 ? garnish : '#FBF8F1'} />)}
          <path d="M44 52q16 6 32 0" stroke="#FBF8F1" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity=".8" />
          <path d="M84 50c6-6 12-4 14 1-5 3-10 3-14-1z" fill="#3E7B3A" />
        </g>
      )}
    </svg>
  );
}
