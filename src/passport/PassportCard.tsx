import { motion } from 'motion/react';
import type { Passport } from '../../shared/types.ts';
import { Emoji, personaEmoji } from '../ui/Emoji.tsx';
import { Radar } from '../ui/Radar.tsx';
import BlurText from '../ui/reactbits/BlurText.tsx';
import { Bar } from '../ui/bits.tsx';

const HEAT = ['No heat', 'Mild', 'Medium', 'Hot'];

/** The passport itself: persona, taste DNA, cuisines, favourites, explorer score, rules. */
/** guest = a ready-made vibe picked at the table, not a real passport: say so, and show no order history. */
export function PassportCard({ p, compact = false, guest = false }: { p: Passport; compact?: boolean; guest?: boolean }) {
  return (
    <motion.article initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[28px] border border-line bg-card shadow-[0_20px_40px_-28px_rgba(27,26,23,.45)]">
      <div className="relative bg-forest px-5 pb-5 pt-4 text-card">
        <div className="text-[11px] font-semibold uppercase tracking-[.16em] text-card/70">{guest ? 'Guest taste' : 'TasteMatch passport'}</div>
        <div className="mt-3 text-[15px] text-card/80">{p.name} · {guest ? 'picked a vibe' : `from ${p.sources.length ? p.sources.join(', ') : 'a taste test'}`}</div>
        <h2 className="pr-20 font-display text-[28px] leading-[1.05]"><BlurText key={p.persona} text={p.persona} animateBy="words" trigger="load" delay={120} /></h2>
        <Emoji name={personaEmoji(p.persona)} size={compact ? 64 : 84} className="absolute bottom-3 right-4 drop-shadow-lg" />
        <svg className="absolute -right-6 -top-6 opacity-15" width="120" height="120" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="none" stroke="#FBF8F1" strokeWidth="2" strokeDasharray="4 6" /><circle cx="60" cy="60" r="38" fill="none" stroke="#FBF8F1" strokeWidth="2" /></svg>
      </div>
      <div className="flex justify-center pt-3"><Radar layers={[{ taste: p.dna, name: p.name, color: '#C8432B' }]} size={compact ? 200 : 250} /></div>
      <div className={`grid ${guest ? 'grid-cols-2' : 'grid-cols-3'} border-y border-line text-center`}>
        {!guest && <Stat k="Orders read" v={String(p.orders)} />}
        <Stat k="Heat" v={HEAT[p.heatMax]} />
        <Stat k="Diet" v={p.diet} />
      </div>
      {!compact && (
        <div className="space-y-5 px-5 py-5">
          <div>
            <div className="mb-1.5 flex justify-between text-[14px]"><span className="font-semibold">Explorer score</span><span className="tabular-nums text-sub">{p.explorer}/100</span></div>
            <Bar value={p.explorer} color="#E9A23B" label="Explorer score" />
          </div>
          {p.cuisines.length > 0 && (
            <div>
              <div className="mb-2 text-[14px] font-semibold">Cuisines you return to</div>
              <div className="flex flex-wrap gap-2">{p.cuisines.map((c) => <span key={c.name} className="rounded-full bg-paper px-3 py-1.5 text-[14px]">{c.name} <span className="text-sub">{c.share}%</span></span>)}</div>
            </div>
          )}
          {p.favourites.length > 0 && (
            <div>
              <div className="mb-2 text-[14px] font-semibold">Your usual orders</div>
              <ol className="space-y-1 text-[15px]">{p.favourites.slice(0, 3).map((f, i) => <li key={f} className="flex gap-3"><span className="font-display text-chilli">{i + 1}</span>{f}</li>)}</ol>
            </div>
          )}
          <div>
            <div className="mb-2 text-[14px] font-semibold">Always applied</div>
            <p className="text-[14px] text-sub">{p.diet} · {p.allergies.length ? `No ${p.allergies.join(', ')}` : 'No allergies set'} · up to {HEAT[p.heatMax].toLowerCase()}</p>
          </div>
        </div>
      )}
    </motion.article>
  );
}
const Stat = ({ k, v }: { k: string; v: string }) => <div className="px-2 py-3"><div className="text-[12px] text-sub">{k}</div><div className="font-semibold">{v}</div></div>;
