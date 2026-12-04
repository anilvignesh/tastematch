import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { canEat, match, reason } from '../../shared/match.ts';
import { MENU } from '../../shared/menu.ts';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import type { Course, Dish, Passport } from '../../shared/types.ts';
import { BaoSays } from '../ui/Bao.tsx';
import { DishArt } from '../ui/DishArt.tsx';
import { MatchPill, rupees } from '../ui/bits.tsx';
import { DishSheet } from './DishSheet.tsx';
import { Avatar, colorOf } from './shared.tsx';

const COURSES: Course[] = ['Starters', 'Mains', 'Rice', 'Breads', 'Desserts', 'Drinks'];

export function Menu({ view, me, send, onAskBao }: { view: TableView; me: Passport; send: (m: ClientMsg) => void; onAskBao: () => void }) {
  const [open, setOpen] = useState<Dish | null>(null);
  const [surprise, setSurprise] = useState<Dish | null>(null);
  const cartQty = (id: number) => view.cart.find((l) => l.dishId === id)?.qty ?? 0;
  const setQty = (id: number, qty: number) => send({ t: 'cart', dishId: id, qty });
  const shareMissing = view.menu.share.filter((s) => !cartQty(s.dish.id));
  const mine = useMemo(() => MENU.filter((d) => canEat(me, d) && d.course !== 'Drinks').sort((a, b) => match(me, b) - match(me, a)).slice(0, 5), [me]);
  const hiddenForMe = MENU.filter((d) => !canEat(me, d)).length;
  const others = view.members.filter((m) => m.id !== view.me);

  return (
    <div className="flex flex-col gap-6">
      <BaoSays tummy={0.45}>Picked for <b>{view.members.length === 1 ? 'you' : `all ${view.members.length} of you`}</b>, sized for the group. Tap any dish to see why.</BaoSays>

      <button type="button" onClick={onAskBao} className="flex min-h-14 items-center gap-3 rounded-full border border-line bg-card px-5 text-left text-sub shadow-[0_8px_20px_-16px_rgba(27,26,23,.5)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8432B" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        Tell Bao what you're craving…
      </button>

      <section aria-labelledby="share-h">
        <div className="mb-3 flex items-end justify-between">
          <h2 id="share-h" className="font-display text-[26px] leading-none">To share</h2>
          {shareMissing.length > 0 && <button type="button" className="min-h-11 text-[14px] font-semibold text-forest" onClick={() => shareMissing.forEach((s) => setQty(s.dish.id, s.qty))}>Add all</button>}
        </div>
        <div className="space-y-2">
          {view.menu.share.map((s, i) => (
            <motion.button type="button" key={s.dish.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} onClick={() => setOpen(s.dish)} className="flex w-full items-center gap-3 rounded-2xl border border-line bg-card p-2.5 text-left">
              <DishArt dish={s.dish} size={64} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2"><span className="truncate font-semibold">{s.dish.name}</span>{cartQty(s.dish.id) > 0 && <span className="rounded-full bg-forest px-2 text-[12px] font-semibold text-card">×{cartQty(s.dish.id)}</span>}</div>
                <div className="text-[13px] text-sub">{s.qty} {s.dish.course === 'Breads' ? 'pieces' : s.qty === 1 ? 'portion' : 'portions'} · {rupees(s.dish.price * s.qty)}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {view.members.map((m) => (
                    <span key={m.id} className="inline-flex items-center gap-1 rounded-full bg-paper py-0.5 pl-0.5 pr-2 text-[12px] tabular-nums">
                      <Avatar name={m.name} color={colorOf(view.members, m.id)} size={18} />{s.scores[m.id]}%
                    </span>
                  ))}
                </div>
              </div>
            </motion.button>
          ))}
          {view.menu.share.length === 0 && <p className="rounded-2xl bg-card p-4 text-sub">No dish suits everyone. See each person's picks below.</p>}
        </div>
        {view.menu.hiddenForTable > 0 && <p className="mt-2 text-[13px] text-sub">{view.menu.hiddenForTable} dishes are kept out of sharing because someone's diet or allergies rule them out.</p>}
      </section>

      <section aria-labelledby="each-h">
        <h2 id="each-h" className="mb-3 font-display text-[26px] leading-none">For each of you</h2>
        <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 no-scrollbar">
          {view.menu.people.map((p) => {
            const m = view.members.find((x) => x.id === p.name)!;
            if (!m) return null;
            return (
              <div key={p.name} className="w-[78%] shrink-0 snap-start rounded-[24px] border border-line bg-card p-4">
                <div className="mb-3 flex items-center gap-2"><Avatar name={m.name} color={colorOf(view.members, m.id)} size={32} /><span className="font-semibold">{m.id === view.me ? 'You' : m.name}</span><span className="text-[12px] text-sub">{m.persona}</span></div>
                {([['Best match', p.best], ['New for you', p.newForYou], ['To drink', p.drink]] as const).map(([label, pick]) => pick && (
                  <button type="button" key={label} onClick={() => setOpen(pick.dish)} className="flex w-full items-center gap-3 border-t border-line py-2.5 text-left first-of-type:border-0">
                    <DishArt dish={pick.dish} size={44} />
                    <div className="min-w-0 flex-1">
                      <div className={`text-[11px] font-semibold uppercase tracking-wider ${label === 'New for you' ? 'text-plum' : 'text-sub'}`}>{label}{label === 'New for you' && ' · Brave Bite +50'}</div>
                      <div className="truncate font-semibold">{pick.dish.name}</div>
                      {label === 'New for you' && <div className="text-[12px] text-sub">People with a passport like {m.id === view.me ? 'yours' : `${m.name}'s`} loved it</div>}
                    </div>
                    <span className="text-[13px] font-semibold tabular-nums text-forest">{pick.score}%</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
        {others.length === 0 && <p className="text-[13px] text-sub">Invite friends and their picks show up here too.</p>}
      </section>

      <section className="rounded-[24px] bg-forest p-5 text-card">
        <div className="text-[13px] font-semibold uppercase tracking-wider text-card/70">Decision fatigue?</div>
        <div className="font-display text-[24px] leading-tight">Let Bao pick one of your top 5</div>
        {surprise ? (
          <motion.button type="button" initial={{ rotateX: 90 }} animate={{ rotateX: 0 }} onClick={() => setOpen(surprise)} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-card p-2.5 text-left text-ink">
            <DishArt dish={surprise} size={52} /><div className="flex-1"><div className="font-semibold">{surprise.name}</div><div className="text-[13px] text-sub">{reason(me, surprise)}</div></div><MatchPill score={match(me, surprise)} small />
          </motion.button>
        ) : null}
        <button type="button" className="btn mt-3 w-full bg-saffron text-ink" onClick={() => { const pool = mine.filter((d) => d.id !== surprise?.id); setSurprise(pool[Math.floor(Math.random() * pool.length)] ?? null); }}>{surprise ? 'Try another' : 'Surprise me'}</button>
      </section>

      <section aria-labelledby="full-h">
        <h2 id="full-h" className="font-display text-[26px] leading-none">Full menu</h2>
        <p className="mb-2 mt-1 text-[13px] text-sub">Sorted by your match. {hiddenForMe} dishes hidden by your passport rules.</p>
        {COURSES.map((c) => {
          const items = MENU.filter((d) => d.course === c && canEat(me, d)).sort((a, b) => match(me, b) - match(me, a));
          if (!items.length) return null;
          return (
            <div key={c} className="mt-4">
              <h3 className="eyebrow mb-1">{c}</h3>
              <ul>
                {items.map((d) => (
                  <li key={d.id}>
                    <button type="button" onClick={() => setOpen(d)} className="flex min-h-14 w-full items-center gap-3 border-b border-line py-2 text-left">
                      <DishArt dish={d} size={40} />
                      <span className="flex-1"><span className="font-medium">{d.name}</span>{cartQty(d.id) > 0 && <span className="ml-2 text-[12px] font-semibold text-forest">×{cartQty(d.id)}</span>}<span className="block text-[13px] text-sub">{rupees(d.price)}</span></span>
                      <MatchPill score={match(me, d)} small />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
      <DishSheet dish={open} me={me} inCart={open ? cartQty(open.id) : 0} onClose={() => setOpen(null)} onSet={(q) => open && setQty(open.id, q)} />
    </div>
  );
}
