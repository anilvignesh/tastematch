import { Drawer } from 'vaul';
import { useState } from 'react';
import { canEat, match, reason } from '../../shared/match.ts';
import type { Dish, Passport } from '../../shared/types.ts';
import { DishArt } from '../ui/DishArt.tsx';
import { Emoji, aromaEmoji } from '../ui/Emoji.tsx';
import { Radar } from '../ui/Radar.tsx';
import { Heat, MatchPill, rupees } from '../ui/bits.tsx';

/** Dish page as a bottom sheet: picture first, then match, taste fingerprint, smell, what diners say. */
export function DishSheet({ dish, me, inCart, onClose, onSet }: { dish: Dish | null; me: Passport; inCart: number; onClose: () => void; onSet: (qty: number) => void }) {
  return (
    <Drawer.Root open={!!dish} onOpenChange={(o) => !o && onClose()}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-ink/40" />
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
        <div className="relative -mx-5 mb-3 flex justify-center py-5" style={{ background: `radial-gradient(110% 90% at 50% 15%, ${dish.art.sauce}40, ${dish.art.sauce}12 60%, #F5EFE3)` }}><DishArt dish={dish} size={210} /></div>
        <div className="eyebrow">{dish.course}{dish.tags.length ? ` · ${dish.tags.join(' · ')}` : ''}</div>
        <Drawer.Title className="mt-1 font-display text-[30px] leading-tight">{dish.name}</Drawer.Title>
        <div className="mt-2 flex flex-wrap items-center gap-2"><MatchPill score={score} /><span className="text-[15px] text-sub">{reason(me, dish)}</span></div>
        <p className="mt-3 text-[15px] leading-relaxed text-sub">{dish.desc}</p>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
          <span className="font-semibold">{rupees(dish.price)}</span><Heat level={dish.heat} /><span className="text-sub">Serves {dish.serves}</span><span className="text-sub">{dish.prep} min</span>
          <span className={`font-semibold ${dish.diet === 'veg' ? 'text-forest' : dish.diet === 'egg' ? 'text-saffron' : 'text-chilli'}`}>{dish.diet === 'veg' ? 'Veg' : dish.diet === 'egg' ? 'Egg' : 'Non-veg'}</span>
        </div>
        {dish.allergens.length > 0 && <p className="mt-1 text-[13px] text-sub">Contains {dish.allergens.join(', ')}</p>}

        <section className="mt-5 rounded-2xl border border-line bg-card p-4">
          <h3 className="font-semibold">Taste fingerprint</h3>
          <div className="flex items-center gap-2">
            <Radar layers={[{ taste: me.dna, name: 'You', color: '#1F4D3A' }, { taste: dish.taste, name: dish.name, color: '#C8432B' }]} size={190} />
            <div className="space-y-2 text-[13px]">
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-chilli" />This dish</div>
              <div className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-forest" />Your taste</div>
            </div>
          </div>
        </section>
        <section className="mt-3 rounded-2xl border border-line bg-card p-4">
          <h3 className="font-semibold">What it smells like</h3>
          <div className="mt-2 flex items-center gap-2">
            <div className="flex gap-1" aria-label={`Aroma strength ${dish.aromaStrength} of 3`}>{[1, 2, 3].map((i) => <span key={i} className={`h-2 w-6 rounded-full ${i <= dish.aromaStrength ? 'bg-saffron' : 'bg-line'}`} />)}</div>
            <span className="text-[14px] text-sub">{['', 'Gentle', 'Fragrant', 'Bold'][dish.aromaStrength]}</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">{dish.aroma.map((a) => <span key={a} className="inline-flex items-center gap-1.5 rounded-full bg-paper py-1 pl-1.5 pr-3 text-[14px]"><Emoji name={aromaEmoji(a)} size={22} />{a}</span>)}</div>
        </section>
        <section className="mt-3 rounded-2xl border border-line bg-card p-4">
          <h3 className="font-semibold">What diners say</h3>
          <div className="mt-2 flex gap-6">
            <div><div className="font-display text-[26px]">{dish.rating.toFixed(1)}</div><div className="text-[12px] text-sub">rating</div></div>
            <div><div className="font-display text-[26px]">{dish.reorder}%</div><div className="text-[12px] text-sub">would order again</div></div>
          </div>
          <ul className="mt-2 space-y-1 text-[14px] italic text-sub">{dish.reviews.map((r) => <li key={r}>"{r}"</li>)}</ul>
          <p className="mt-2 text-[11px] text-sub">Sample ratings and reviews.</p>
        </section>
      </div>
      <div className="border-t border-line bg-paper px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3">
        {ok ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center rounded-full border border-line bg-card">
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
