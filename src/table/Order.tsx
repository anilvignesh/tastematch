import { useAutoAnimate } from '@formkit/auto-animate/react';
import NumberFlow from '@number-flow/react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { dish } from '../../shared/menu.ts';
import { hunger, type HungerBand } from '../../shared/hunger.ts';
import { stillPicking } from '../../shared/picking.ts';
import { canEat } from '../../shared/match.ts';
import { passportOf } from './shared.tsx';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import { REWARD_AT, earn, useAccount } from '../lib/account.ts';
import { buzz } from '../lib/feedback.ts';
import StarBorder from '../ui/reactbits/StarBorder.tsx';
import { Cooking } from '../ui/Cooking.tsx';
import { Bao } from '../ui/Bao.tsx';
import { Emoji } from '../ui/Emoji.tsx';
import { DishArt } from '../ui/DishArt.tsx';
import { Bar, Dock, rupees } from '../ui/bits.tsx';


export function Order({ view, send, onMenu }: { view: TableView; send: (m: ClientMsg) => void; onMenu: () => void }) {
  const account = useAccount();
  const last = view.orders[view.orders.length - 1];
  const [justSent, setJustSent] = useState<number | null>(null);
  const prevCount = useRef(view.orders.length);
  const [cartList] = useAutoAnimate();
  const picking = stillPicking(view.members, view.cart, view.me);
  const [confirmSend, setConfirmSend] = useState(false);
  const pickingKey = picking.map((m) => m.id).join();
  useEffect(() => { setConfirmSend(false); }, [pickingKey]);
  const braveIds = new Set(view.menu.people.find((p) => p.name === view.me)?.newForYou ? [view.menu.people.find((p) => p.name === view.me)!.newForYou!.dish.id] : []);

  useEffect(() => {
    if (view.orders.length > prevCount.current) {
      setJustSent(view.orders[view.orders.length - 1].number);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) confetti({ particleCount: 70, spread: 60, origin: { y: 0.35 }, colors: ['#FFB020', '#FF4D3D', '#3DDC97'] });
    }
    prevCount.current = view.orders.length;
  }, [view.orders]);

  const ordered = [...new Set(view.orders.flatMap((o) => o.lines.map((l) => l.dishId)))].filter((id) => { const me = view.members.find((m) => m.id === view.me); return !me || canEat(passportOf(me), dish(id)); });
  // "Did it match?" opens once the food is on the table: you can't rate what you haven't eaten.
  const mine = view.members.find((m) => m.id === view.me);
  // Only dishes I could eat: a vegetarian doesn't rate the Butter Chicken.
  const rateable = [...new Set(view.orders.filter((o) => o.served).flatMap((o) => o.lines.map((l) => l.dishId)))].filter((id) => !mine || canEat(passportOf(mine), dish(id)));
  const myRatings = (id: number) => (view.me ? view.ratings[id]?.[view.me] : undefined);
  const rate = (id: number, value: 1 | 0 | -1) => {
    const first = myRatings(id) === undefined;
    buzz(value === 1 ? 'success' : 'tap');
    send({ t: 'rate', dishId: id, value });
    if (first) { earn(20, `rated-${id}`); if (braveIds.has(id)) earn(50, 'Brave Bite'); }
  };
  const allRated = ordered.length > 0 && ordered.every((id) => myRatings(id) !== undefined);
  const waiting = ordered.length > 0 && rateable.length === 0;
  const points = account?.points ?? 0;

  return (
    <div className="flex flex-col gap-5">
      {view.cart.length > 0 && (
        <section aria-labelledby="cart-h">
          <h2 id="cart-h" className="mb-3 font-display text-[24px] leading-none">{view.orders.length ? 'Add to your order' : 'Your order'}</h2>
          <ul ref={cartList} className="divide-y divide-line rounded-[24px] border border-line bg-card px-3">
            {view.cart.map((l) => {
              const d = dish(l.dishId);
              const mineToEdit = !!view.me;
              return (
                <li key={l.dishId} className="flex items-center gap-3 py-3">
                  <DishArt dish={d} size={48} />
                  <div className="min-w-0 flex-1"><div className="truncate font-semibold">{d.name}</div><div className="text-[13px] text-sub">{rupees(d.price * l.qty)}</div></div>
                  {mineToEdit && (
                    <div className="flex items-center rounded-full border border-line">
                      <button type="button" aria-label={`One less ${d.name}`} onClick={() => send({ t: 'cart', dishId: l.dishId, qty: l.qty - 1 })} className="h-11 w-11 text-[20px]">−</button>
                      <span className="w-5 text-center font-semibold tabular-nums">{l.qty}</span>
                      <button type="button" aria-label={`One more ${d.name}`} onClick={() => send({ t: 'cart', dishId: l.dishId, qty: l.qty + 1 })} className="h-11 w-11 text-[20px]">+</button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="mt-3 flex justify-between px-1 text-[17px]"><span className="font-semibold">Total</span><span className="font-semibold tabular-nums">{rupees(view.total)}</span></div>
          <p className="px-1 text-[12px] text-sub">👀 Live for the whole table · taxes extra</p>
          <HungerMeter lines={[...view.orders.flatMap((o) => o.lines), ...view.cart]} people={view.members.length} />
        </section>
      )}

      {view.cart.length === 0 && !last && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Bao mood="hungry" size={120} />
          <h2 className="font-display text-[24px]">Nothing ordered yet</h2>

          <button type="button" className="btn btn-primary" onClick={onMenu}>Go to the menu</button>
        </div>
      )}

      <AnimatePresence>
        {last && justSent === last.number && (
          <motion.section initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-[28px] bg-forest p-5 text-center text-paper shadow-[0_8px_0_#B97700]">
            <div className="flex justify-center"><Bao mood="eating" tummy={0.85} size={110} /></div>
            <div className="text-[13px] font-bold uppercase tracking-wider text-paper/70">Order #{last.number} · Table {view.code}</div>
            <div className="mt-1 font-display text-[28px] leading-none">Sent! 🔥</div>
            <div className="mt-1 font-display text-[22px] tabular-nums">{rupees(last.total)}</div>

          </motion.section>
        )}
      </AnimatePresence>

      {view.orders.length > 0 && (
        <section aria-labelledby="live-h" className="rounded-[24px] border border-line bg-card p-4">
          <ul className="mt-2 space-y-2">
            {view.orders.map((o) => (
              <li key={o.number} className="flex items-center justify-between text-[15px]">
                <span className="flex items-center gap-2 font-display text-[18px]">{o.served ? <span className="grid h-[52px] w-[52px] place-items-center"><Emoji name="fork_and_knife_with_plate" size={32} /></span> : o.seen ? <Cooking size={52} /> : <span className="grid h-[52px] w-[52px] place-items-center"><span className="h-3 w-3 animate-ping rounded-full bg-forest" /></span>}#{o.number}</span>
                <span className={`rounded-full px-3 py-1.5 text-[14px] font-bold ${o.served ? 'bg-saffron-soft text-saffron' : o.seen ? 'bg-chilli-soft text-chilli' : 'bg-forest-soft text-forest'}`}>{o.served ? 'Served' : o.seen ? 'Cooking' : 'Sent'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {waiting && (
        <div className="flex items-center gap-3 rounded-[24px] border border-dashed border-line p-4 text-[14px] text-sub">
          <Bao mood="thinking" size={48} />Rate it once the food is on your table.
        </div>
      )}
      {rateable.length > 0 && (
        <section aria-labelledby="rate-h">
          <h2 id="rate-h" className="font-display text-[22px] leading-none">Did it match?</h2>
          <p className="mb-3 mt-1 text-[14px] font-semibold text-forest">+20 points each</p>
          <ul className="space-y-2">
            {rateable.map((id) => {
              const d = dish(id), r = myRatings(id);
              return (
                <li key={id} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-2.5">
                  <DishArt dish={d} size={64} />
                  <div className="min-w-0 flex-1">
                  <div className="font-semibold">{d.name}{braveIds.has(id) && <span className="ml-1.5 rounded bg-plum/10 px-1.5 text-[11px] font-semibold text-plum">Brave Bite</span>}</div>
                  <div className="mt-1.5 flex gap-1" role="group" aria-label={`Rate ${d.name}`}>
                    {([[1, 'Loved it', '😍'], [0, 'Kind of', '🙂'], [-1, 'Not for me', '😕']] as const).map(([v, label, face]) => (
                      <motion.button type="button" key={v} aria-label={label} aria-pressed={r === v} onClick={() => rate(id, v)} whileTap={{ scale: 1.3 }} className={`grid h-12 w-12 place-items-center rounded-2xl text-[24px] ${r === v ? (v === 1 ? 'bg-forest' : v === 0 ? 'bg-saffron' : 'bg-chilli') : 'bg-paper'} ${r !== undefined && r !== v ? 'opacity-40' : ''}`}>{face}</motion.button>
                    ))}
                  </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {account && view.orders.length > 0 && (
        <section className="rounded-[24px] bg-saffron-soft p-4">
          <div className="flex items-center gap-3">
            <Bao mood={allRated ? 'happy' : 'idle'} tummy={allRated ? 1 : 0.85} size={56} />
            <div className="flex-1">
              <div className="font-display text-[22px] leading-none"><NumberFlow value={points} /> <span className="font-sans text-[14px] font-semibold">points</span></div>
              <div className="text-[13px] font-semibold text-sub">{points >= REWARD_AT ? '🍨 Free dessert unlocked' : `🍨 ${REWARD_AT - points} to a free dessert`}</div>
            </div>
          </div>
          <div className="mt-3"><Bar value={(points / REWARD_AT) * 100} color="#C8432B" label="Points to free dessert" /></div>
          {account.badges.filter((b) => !b.startsWith('rated-')).length > 0 && <div className="mt-3 flex flex-wrap gap-2">{account.badges.filter((b) => !b.startsWith('rated-')).map((b) => <span key={b} className="inline-flex items-center gap-1.5 rounded-full bg-card py-1 pl-1.5 pr-3 text-[13px] font-semibold"><Emoji name={b === 'Brave Bite' ? 'compass' : 'trophy'} size={20} />{b}</span>)}</div>}
        </section>
      )}


      {view.cart.length > 0 && <Dock>{confirmSend && picking.length > 0 && <p role="status" className="mb-2 text-center text-[14px] font-semibold text-ink">{names(picking.map((m) => m.name))} {picking.length === 1 ? "hasn't" : "haven't"} added anything yet.</p>}<StarBorder as="button" color="#FFF6EA" backgroundColor="#FFB020" textColor="#120E0C" radius={20} thickness={2} className="btn w-full font-display text-[19px]" disabled={!view.me} onClick={() => { if (picking.length && !confirmSend) { buzz(); setConfirmSend(true); return; } buzz('success'); send({ t: 'send' }); }}>{confirmSend && picking.length ? `Send anyway · ${rupees(view.total)}` : `Send to kitchen · ${rupees(view.total)}`}</StarBorder></Dock>}
    </div>
  );
}

const BAND_COLOUR: Record<HungerBand, string> = { 'Not enough': '#FF4D3D', 'About right': '#FFB020', Plenty: '#3DDC97' };

/** How full the table will be, counting what was already sent plus the cart. */
function HungerMeter({ lines, people }: { lines: { dishId: number; qty: number }[]; people: number }) {
  const h = hunger(lines, people);
  const col = BAND_COLOUR[h.band];
  const hint = h.band === 'Not enough'
    ? `Add about ${h.morePortions} more ${h.morePortions === 1 ? 'portion' : 'portions'}. A curry fills 2. Starters and naan are sides.`
    : h.band === 'About right' ? `Looks right for ${people}.` : `Plenty for ${people}. You could skip one.`
  const shown = h.needsCurry ? `Naan and rice need a curry. ${h.band === 'Not enough' ? 'Add a main.' : 'Add a main to go with them.'}` : hint;
  return (
    <div className="mt-4 flex items-center gap-3 rounded-[22px] bg-card p-3" role="group" aria-label={`Hunger meter: ${h.band}`}>
      <Bao mood={h.band === 'Not enough' ? 'hungry' : 'happy'} tummy={Math.min(1, h.ratio / 1.3)} size={64} label="Bao's tummy" />
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-[19px] leading-none" style={{ color: col }}>{h.band}</span>
          <span className="text-[13px] text-sub">{people} {people === 1 ? 'person' : 'people'}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-line">
          <motion.div className="h-full rounded-full" initial={false} animate={{ width: `${Math.min(100, (h.ratio / 1.6) * 100)}%`, backgroundColor: col }} transition={{ type: 'spring', stiffness: 120, damping: 16 }} />
        </div>
        <p className="text-[13px] leading-snug text-sub">{shown}</p>
      </div>
    </div>
  );
}

/** "Meera", "Meera and Kabir", "Meera, Kabir and 2 more". */
function names(list: string[]): string {
  if (list.length <= 1) return list[0] ?? '';
  if (list.length === 2) return `${list[0]} and ${list[1]}`;
  return `${list[0]}, ${list[1]} and ${list.length - 2} more`;
}
