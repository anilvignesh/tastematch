import { useAutoAnimate } from '@formkit/auto-animate/react';
import NumberFlow from '@number-flow/react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { dish } from '../../shared/menu.ts';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import { REWARD_AT, earn, useAccount } from '../lib/account.ts';
import { buzz } from '../lib/feedback.ts';
import StarBorder from '../ui/reactbits/StarBorder.tsx';
import { Cooking } from '../ui/Cooking.tsx';
import { Bao } from '../ui/Bao.tsx';
import { Emoji } from '../ui/Emoji.tsx';
import { DishArt } from '../ui/DishArt.tsx';
import { Bar, Dock, rupees } from '../ui/bits.tsx';

const LINES = ['Bao has already started drooling.', 'The tandoor just got a little warmer.', 'Good choices. Bao approves, loudly.', 'Chef says: great taste runs in this table.'];

export function Order({ view, send, onMenu }: { view: TableView; send: (m: ClientMsg) => void; onMenu: () => void }) {
  const account = useAccount();
  const last = view.orders[view.orders.length - 1];
  const [justSent, setJustSent] = useState<number | null>(null);
  const prevCount = useRef(view.orders.length);
  const [cartList] = useAutoAnimate();
  const braveIds = new Set(view.menu.people.find((p) => p.name === view.me)?.newForYou ? [view.menu.people.find((p) => p.name === view.me)!.newForYou!.dish.id] : []);

  useEffect(() => {
    if (view.orders.length > prevCount.current) {
      setJustSent(view.orders[view.orders.length - 1].number);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) confetti({ particleCount: 70, spread: 60, origin: { y: 0.35 }, colors: ['#1F4D3A', '#C8432B', '#E9A23B'] });
    }
    prevCount.current = view.orders.length;
  }, [view.orders]);

  const ordered = [...new Set(view.orders.flatMap((o) => o.lines.map((l) => l.dishId)))];
  // "Did it match?" opens once the kitchen has the order, not the second it is sent.
  const rateable = [...new Set(view.orders.filter((o) => o.seen).flatMap((o) => o.lines.map((l) => l.dishId)))];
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
          <h2 id="cart-h" className="mb-3 font-display text-[28px] leading-none">{view.orders.length ? 'Add to your order' : 'Your order'}</h2>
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
          <p className="px-1 text-[13px] text-sub">Everyone at the table sees this order live. Taxes extra.</p>
        </section>
      )}

      {view.cart.length === 0 && !last && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <Bao mood="hungry" size={120} />
          <h2 className="font-display text-[28px]">Nothing ordered yet</h2>
          <p className="text-sub">Pick from the table menu, or ask Bao.</p>
          <button type="button" className="btn btn-primary" onClick={onMenu}>Go to the menu</button>
        </div>
      )}

      <AnimatePresence>
        {last && justSent === last.number && (
          <motion.section initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-[28px] bg-forest p-5 text-center text-card">
            <div className="flex justify-center"><Bao mood="eating" tummy={0.85} size={110} /></div>
            <div className="text-[13px] font-semibold uppercase tracking-wider text-card/70">Order #{last.number} · Table {view.code}</div>
            <div className="mt-1 font-display text-[30px]">Sent to the kitchen</div>
            <div className="mt-1 tabular-nums">{rupees(last.total)}</div>
            <p className="mt-2 text-card/80">{LINES[last.number % LINES.length]}</p>
          </motion.section>
        )}
      </AnimatePresence>

      {view.orders.length > 0 && (
        <section aria-labelledby="live-h" className="rounded-[24px] border border-line bg-card p-4">
          <h2 id="live-h" className="font-display text-[22px]">Live</h2>
          <ul className="mt-2 space-y-2">
            {view.orders.map((o) => (
              <li key={o.number} className="flex items-center justify-between text-[15px]">
                <span className="flex items-center gap-2">{o.seen && <Cooking size={40} />}Order #{o.number} · {o.lines.reduce((n, l) => n + l.qty, 0)} items</span>
                <span className={`rounded-full px-2.5 py-1 text-[13px] font-semibold ${o.seen ? 'bg-forest-soft text-forest' : 'bg-saffron-soft'}`}>{o.seen ? 'Kitchen is cooking' : 'Waiting for kitchen'}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {waiting && (
        <div className="flex items-center gap-3 rounded-[24px] border border-dashed border-line p-4 text-[14px] text-sub">
          <Bao mood="thinking" size={48} />Once the kitchen picks up your order, I'll ask how each dish was.
        </div>
      )}
      {rateable.length > 0 && (
        <section aria-labelledby="rate-h">
          <h2 id="rate-h" className="font-display text-[26px] leading-none">Did it match?</h2>
          <p className="mb-3 mt-1 text-[14px] text-sub">After you eat, tell Bao. Every rating teaches your passport. +20 points each.</p>
          <ul className="space-y-2">
            {rateable.map((id) => {
              const d = dish(id), r = myRatings(id);
              return (
                <li key={id} className="flex items-center gap-3 rounded-2xl border border-line bg-card p-2.5">
                  <DishArt dish={d} size={52} />
                  <div className="min-w-0 flex-1">
                  <div className="font-medium">{d.name}{braveIds.has(id) && <span className="ml-1.5 rounded bg-plum/10 px-1.5 text-[11px] font-semibold text-plum">Brave Bite</span>}</div>
                  <div className="mt-1.5 flex gap-1" role="group" aria-label={`Rate ${d.name}`}>
                    {([[1, 'Yes'], [0, 'Kind of'], [-1, 'No']] as const).map(([v, label]) => (
                      <button type="button" key={v} aria-pressed={r === v} onClick={() => rate(id, v)} className={`min-h-11 rounded-full px-3 text-[13px] font-semibold ${r === v ? (v === 1 ? 'bg-forest text-card' : v === 0 ? 'bg-saffron text-ink' : 'bg-chilli text-card') : 'bg-paper'}`}>{label}</button>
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
              <div className="text-[13px] text-sub">{points >= REWARD_AT ? 'Free dessert unlocked for your next visit (sample reward).' : `${REWARD_AT - points} more for a free dessert next visit`}</div>
            </div>
          </div>
          <div className="mt-3"><Bar value={(points / REWARD_AT) * 100} color="#C8432B" label="Points to free dessert" /></div>
          {account.badges.filter((b) => !b.startsWith('rated-')).length > 0 && <div className="mt-3 flex flex-wrap gap-2">{account.badges.filter((b) => !b.startsWith('rated-')).map((b) => <span key={b} className="inline-flex items-center gap-1.5 rounded-full bg-card py-1 pl-1.5 pr-3 text-[13px] font-semibold"><Emoji name={b === 'Brave Bite' ? 'compass' : 'trophy'} size={20} />{b}</span>)}</div>}
        </section>
      )}


      {view.cart.length > 0 && <Dock><StarBorder as="button" color="#E9A23B" backgroundColor="#1F4D3A" textColor="#FBF8F1" radius={18} thickness={2} className="btn w-full text-[17px] font-semibold" disabled={!view.me} onClick={() => { buzz('success'); send({ t: 'send' }); }}>Send to kitchen · {rupees(view.total)}</StarBorder></Dock>}
    </div>
  );
}
