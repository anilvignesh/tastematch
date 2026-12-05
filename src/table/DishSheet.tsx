import { Drawer } from 'vaul';
import { useState } from 'react';
import { canEat, match, reason } from '../../shared/match.ts';
import type { Dish, Passport } from '../../shared/types.ts';
import { DishHero } from '../ui/DishArt.tsx';
import { Emoji, aromaEmoji } from '../ui/Emoji.tsx';
import { Radar } from '../ui/Radar.tsx';
import { Heat, MatchPill, rupees } from '../ui/bits.tsx';

/** Dish page as a bottom sheet: picture first, then match, taste fingerprint, smell, what diners say. */
export function DishSheet({ dish, me, inCart, onClose, onSet }: { dish: Dish | null; me: Passport; inCart: number; onClose: () => void; onSet: (qty: number) => void }) {
  return (
    <Drawer.Root open={!!dish} onOpenChange={(o) => !o && onClose()}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-[460px] flex-col rounded-t-[28px] bg-paper outline-none">
          <Drawer.Handle className="mt-3" />
          {dish && <Body key={dish.id} dish={dish} me={me} inCart={inCart} onSet={(q) => { onSet(q); onClose(); }} />}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

function Body({ dish, me, inCart, onSet }: { dish: Dish; me: Passport; inCart: number; onSet: (qty: number) => void }) {
  const [qty, setQty] = useState(inCart || 1);
  const ok = canEat(me, dish);
  const score = match(me, dish);
  return (
    <>
      <div className="overflow-y-auto px-5 pb-4">
        <div className="relative -mx-5 mb-1 h-[280px]">
          <DishHero dish={dish} className="absolute inset-0" shade />
          <div className="absolute inset-x-5 bottom-3">
            <Drawer.Title className="text-[28px] font-bold leading-[31px] tracking-[-1px] text-white">{dish.name}</Drawer.Title>
          </div>
          <span className="absolute right-4 top-4"><MatchPill score={score} /></span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[22px]">{rupees(dish.price)}</span>
          <Heat level={dish.heat} />
          <span className={`rounded-md border-2 px-1.5 text-[12px] font-bold ${dish.diet === 'veg' ? 'border-saffron text-saffron' : dish.diet === 'egg' ? 'border-forest text-forest' : 'border-chilli text-chilli'}`}>{dish.diet === 'veg' ? 'VEG' : dish.diet === 'egg' ? 'EGG' : 'NON-VEG'}</span>
          <span className="rounded-full bg-card px-2.5 py-1 text-[13px] font-semibold">👥 {dish.serves}</span>
          <span className="rounded-full bg-card px-2.5 py-1 text-[13px] font-semibold">⏱ {dish.prep}m</span>
          {dish.allergens.map((al) => <span key={al} className="rounded-full bg-chilli-soft px-2.5 py-1 text-[12px] font-bold uppercase text-chilli">{al}</span>)}
        </div>
        <p className="mt-2 text-[15px] text-sub">{reason(me, dish)}</p>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <section className="rounded-[22px] bg-card p-3" aria-label="Taste: you versus this dish">
            <Radar layers={[{ taste: me.dna, name: 'You', color: 'var(--ink)' }, { taste: dish.taste, name: dish.name, color: 'var(--accent)' }]} size={150} />
            <div className="flex justify-center gap-3 text-[12px] font-semibold"><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-forest" />You</span><span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-chilli" />Dish</span></div>
          </section>
          <section className="flex flex-col justify-between rounded-[22px] bg-card p-3" aria-label="Diner ratings, sample data">
            <div><div className="font-display text-[30px] leading-none">{dish.rating.toFixed(1)}<span className="text-[20px] text-forest">★</span></div></div>
            <div><div className="font-display text-[30px] leading-none text-saffron">{dish.reorder}%</div><div className="text-[12px] font-semibold text-sub">order again</div></div>
          </section>
        </div>
        <section className="mt-3 rounded-[22px] bg-card p-3" aria-label={`Aroma, ${['', 'gentle', 'fragrant', 'bold'][dish.aromaStrength]}`}>
          <div className="flex flex-wrap gap-2">{dish.aroma.map((a) => <span key={a} className="inline-flex items-center gap-1.5 rounded-full bg-paper py-1 pl-1 pr-3 text-[14px] font-semibold"><Emoji name={aromaEmoji(a)} size={26} />{a}</span>)}</div>
        </section>
        <p className="mt-3 text-[15px] italic text-sub">“{dish.reviews[0]}”</p>
      </div>
      <div className="border-t border-line bg-paper px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
        {ok ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full border border-transparent bg-card">
              <button type="button" aria-label="One less" onClick={() => setQty(Math.max(inCart ? 0 : 1, qty - 1))} className="h-12 w-12 text-[22px]">−</button>
              <span className="w-6 text-center font-semibold tabular-nums" aria-live="polite">{qty}</span>
              <button type="button" aria-label="One more" onClick={() => setQty(Math.min(20, qty + 1))} className="h-12 w-12 text-[22px]">+</button>
            </div>
            <button type="button" className="btn btn-primary flex-1" onClick={() => onSet(qty)}>{qty === 0 ? 'Remove' : inCart ? `Update · ${rupees(dish.price * qty)}` : `Add · ${rupees(dish.price * qty)}`}</button>
          </div>
        ) : (
          <p className="py-3 text-center text-[14px] font-semibold text-chilli">Hidden for you: your passport rules out this dish.</p>
        )}
      </div>
    </>
  );
}
