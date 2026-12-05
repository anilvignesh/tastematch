import NumberFlow from '@number-flow/react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { canEat, match, shareReason, type Pick } from '../../shared/match.ts';
import { MENU } from '../../shared/menu.ts';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import type { Course, Dish, Passport } from '../../shared/types.ts';
import { buzz } from '../lib/feedback.ts';
import { DishArt, DishHero } from '../ui/DishArt.tsx';
import { SwipeRow } from '../ui/SwipeRow.tsx';
import ClickSpark from '../ui/reactbits/ClickSpark.tsx';
import { Heat, MatchPill, rupees } from '../ui/bits.tsx';
import { DishSheet } from './DishSheet.tsx';
import { Avatar, colorOf } from './shared.tsx';

const COURSES: Course[] = ['Starters', 'Mains', 'Rice', 'Breads', 'Desserts', 'Drinks'];

export function Menu({ view, me, send, onAskBao }: { view: TableView; me: Passport; send: (m: ClientMsg) => void; onAskBao: () => void }) {
  const [open, setOpen] = useState<Dish | null>(null);
  const [surprise, setSurprise] = useState<Dish | null>(null);
  const [heroIdx, setHeroIdx] = useState(0);
  const [emblaRef, embla] = useEmblaCarousel({ align: 'start', containScroll: 'trimSnaps' });
  useEffect(() => { if (!embla) return; const on = () => setHeroIdx(embla.selectedScrollSnap()); embla.on('select', on); return () => { embla.off('select', on); }; }, [embla]);
  const [shareList] = useAutoAnimate();
  const cartQty = (id: number) => view.cart.find((l) => l.dishId === id)?.qty ?? 0;
  const setQty = (id: number, qty: number) => send({ t: 'cart', dishId: id, qty });
  const quickAdd = (d: Dish, by = 1) => {
    const before = cartQty(d.id);
    setQty(d.id, before + by);
    toast.success(`Added ${d.name}${by > 1 ? ` ×${by}` : ''}`, { action: { label: 'Undo', onClick: () => setQty(d.id, before) }, duration: 2500 });
  };
  const people = view.members.map((m) => ({ id: m.id, name: m.id === view.me ? 'you' : m.name, diet: m.diet, allergies: m.allergies }));
  const hero = useMemo(() => [...view.menu.share].filter((s) => s.dish.course !== 'Breads' && s.dish.course !== 'Rice').sort((a, b) => b.score - a.score).slice(0, 3), [view.menu.share]);
  const rest = view.menu.share.filter((s) => !hero.includes(s));
  const mine = useMemo(() => MENU.filter((d) => canEat(me, d) && d.course !== 'Drinks').sort((a, b) => match(me, b) - match(me, a)).slice(0, 5), [me]);
  const hiddenForMe = MENU.filter((d) => !canEat(me, d)).length;
  const others = view.members.filter((m) => m.id !== view.me);
  const shareMissing = view.menu.share.filter((s) => !cartQty(s.dish.id));

  return (
    <ClickSpark sparkColor={['#FFB020', '#FF4D3D', '#3DDC97']} sparkCount={10} sparkRadius={22} duration={450}>
    <div className="flex flex-col gap-7">
      <button type="button" onClick={onAskBao} className="flex min-h-14 items-center gap-3 rounded-2xl border border-line bg-card px-4 text-left text-[16px] text-sub">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FFB020" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        Ask Bao: “spicy, no fish”…
      </button>

      {hero.length > 0 && (
        <section aria-labelledby="hero-h" className="scroll-mt-24">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <div className="eyebrow">Bao's top {hero.length}</div>
              <h2 id="hero-h" className="mt-1 font-display text-[22px] leading-none">{view.members.length > 1 ? `For all ${view.members.length} of you` : 'For you'}</h2>
            </div>
            <div className="flex gap-0.5 pb-1">{hero.map((h, i) => <button key={i} type="button" aria-label={`Show pick ${i + 1}: ${h.dish.name}`} onClick={() => embla?.scrollTo(i)} className="grid h-8 w-6 place-items-center"><span className={`h-1.5 rounded-full transition-all ${i === heroIdx ? 'w-5 bg-forest' : 'w-1.5 bg-line'}`} /></button>)}</div>
          </div>
          <div ref={emblaRef} className="-mx-5 overflow-hidden px-5 pb-2"><div className="flex gap-3">
            {hero.map((s, i) => <HeroCard key={s.dish.id} rank={i + 1} pick={s} line={shareReason(s.dish, people, s.scores)} inCart={cartQty(s.dish.id)} onOpen={() => setOpen(s.dish)} onAdd={() => { buzz('success'); quickAdd(s.dish, s.qty); }} />)}
          </div></div>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="share-h" className="scroll-mt-24">
          <div className="mb-3 flex items-end justify-between">
            <h2 id="share-h" className="font-display text-[22px] leading-none">To share</h2>
            {shareMissing.length > 0 && <button type="button" className="min-h-11 text-[14px] font-semibold text-forest" onClick={() => { buzz('success'); shareMissing.forEach((s) => setQty(s.dish.id, s.qty)); toast.success(`Added ${shareMissing.length} dishes for the table`); }}>Add all {view.menu.share.length}</button>}
          </div>
          <div ref={shareList} className="space-y-2">
            {rest.map((s, i) => (
              <SwipeRow key={s.dish.id} hint={i === 0} onOpen={() => setOpen(s.dish)} onAdd={() => quickAdd(s.dish, s.qty)} addLabel={`Add ${s.qty} ${s.dish.name}`}>
                <DishArt dish={s.dish} size={64} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="truncate font-semibold">{s.dish.name}</span>{cartQty(s.dish.id) > 0 && <InCart n={cartQty(s.dish.id)} />}</div>
                  <div className="mt-0.5 flex items-center gap-2 text-[14px] text-sub"><span className="font-semibold text-ink">×{s.qty}</span>{rupees(s.dish.price * s.qty)}<Heat level={s.dish.heat} /></div>
                </div>
              </SwipeRow>
            ))}
          </div>
          {view.menu.hiddenForTable > 0 && <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-[13px] font-semibold text-sub">🔒 {view.menu.hiddenForTable} hidden for diets & allergies</span>}
        </section>
      )}
      {view.menu.share.length === 0 && <p className="rounded-2xl bg-card p-4 text-sub">Nothing suits everyone. Pick per person below.</p>}

      <section aria-labelledby="each-h" className="scroll-mt-24">
        <h2 id="each-h" className="mb-3 font-display text-[22px] leading-none">Just for you{others.length ? ' all' : ''}</h2>
        <div className="space-y-4">
          {view.menu.people.map((p) => {
            const m = view.members.find((x) => x.id === p.name);
            if (!m) return null;
            const picks = ([['Best', p.best], ['New', p.newForYou], ['Drink', p.drink]] as const).filter(([, pk]) => pk);
            return (
              <div key={p.name}>
                <div className="mb-2 flex items-center gap-2"><Avatar name={m.name} color={colorOf(view.members, m.id)} size={28} /><span className="text-[15px] font-semibold">{m.id === view.me ? 'You' : m.name}</span></div>
                <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 no-scrollbar">
                  {picks.map(([label, pick]) => (
                    <div key={label} className="relative w-[132px] shrink-0 overflow-hidden rounded-2xl bg-card">
                      <button type="button" onClick={() => setOpen(pick!.dish)} className="block w-full text-left">
                        <DishHero dish={pick!.dish} className="h-[112px]" />
                        <span className="absolute left-2 top-2 rounded-full bg-paper/80 px-2 py-0.5 text-[11px] font-semibold text-ink">{label === 'New' ? 'New to you' : label}</span>
                        <span className="absolute right-2 top-2 rounded-full bg-paper/80 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-forest">{pick!.score}%</span>
                        <span className="block px-2.5 pt-2 line-clamp-1 text-[14px] font-semibold">{pick!.dish.name}</span>
                      </button>
                      <button type="button" aria-label={`Add ${pick!.dish.name}`} onClick={() => { buzz('success'); quickAdd(pick!.dish); }} className="m-2 mt-1 flex h-9 w-[calc(100%-16px)] items-center justify-center rounded-xl bg-paper text-[14px] font-semibold text-forest">+ {rupees(pick!.dish.price)}</button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border border-line bg-card p-4">
        <div className="text-[16px] font-semibold">Can't decide?</div>
        {surprise && (
          <motion.button key={surprise.id} type="button" initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} onClick={() => setOpen(surprise)} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-paper p-2 text-left text-ink">
            <DishArt dish={surprise} size={64} /><span className="flex-1 font-display text-[18px] leading-tight">{surprise.name}</span><MatchPill score={match(me, surprise)} small />
          </motion.button>
        )}
        <button type="button" className="btn btn-ghost mt-3 w-full" onClick={() => { buzz(); const pool = mine.filter((d) => d.id !== surprise?.id); setSurprise(pool[Math.floor(Math.random() * pool.length)] ?? null); }}>🎲 {surprise ? 'Again' : 'Surprise me'}</button>
      </section>

      <section aria-labelledby="full-h" className="scroll-mt-24">
        <div className="flex items-baseline justify-between"><h2 id="full-h" className="font-display text-[22px] leading-none">Full menu</h2>{hiddenForMe > 0 && <span className="text-[13px] font-semibold text-sub">🔒 {hiddenForMe} hidden</span>}</div>
        {COURSES.map((c) => {
          const items = MENU.filter((d) => d.course === c && canEat(me, d)).sort((a, b) => match(me, b) - match(me, a));
          if (!items.length) return null;
          return (
            <div key={c} className="mt-5">
              <h3 className="eyebrow mb-2">{c}</h3>
              <div className="space-y-1.5">
                {items.map((d) => (
                  <SwipeRow key={d.id} onOpen={() => setOpen(d)} onAdd={() => quickAdd(d)} addLabel={`Add ${d.name}`}>
                    <DishArt dish={d} size={56} />
                    <span className="min-w-0 flex-1"><span className="font-semibold">{d.name}</span>{cartQty(d.id) > 0 && <InCart n={cartQty(d.id)} />}<span className="mt-0.5 flex items-center gap-2 text-[14px] text-sub">{rupees(d.price)}<Heat level={d.heat} /></span></span>
                    <MatchPill score={match(me, d)} small />
                  </SwipeRow>
                ))}
              </div>
            </div>
          );
        })}
      </section>
      <DishSheet dish={open} me={me} inCart={open ? cartQty(open.id) : 0} onClose={() => setOpen(null)} onSet={(q) => { if (open) { setQty(open.id, q); buzz('success'); } }} />
    </div>
    </ClickSpark>
  );
}

const InCart = ({ n }: { n: number }) => <motion.span key={n} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="ml-2 inline-block rounded-full bg-forest px-2 text-[12px] font-semibold text-card">×{n}</motion.span>;

function HeroCard({ rank, pick, line, inCart, onOpen, onAdd }: { rank: number; pick: Pick; line: string; inCart: number; onOpen: () => void; onAdd: () => void }) {
  const d = pick.dish;
  const chips = line.split(' · ');
  return (
    <motion.article initial={{ opacity: 0, y: 24, rotate: rank === 2 ? 2 : -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: rank * 0.12, type: 'spring', stiffness: 120, damping: 16 }}
      className="relative min-w-0 flex-[0_0_86%] overflow-hidden rounded-3xl bg-card">
      <button type="button" onClick={onOpen} className="relative block h-[240px] w-full text-left" aria-label={`${d.name}, ${pick.score}% table match`}>
        <DishHero dish={d} className="absolute inset-0" />
        <span className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-paper/80 text-[13px] font-semibold">{rank}</span>
        <span className="absolute right-3 top-3 rounded-full bg-paper/80 px-2.5 py-1 text-[13px] font-semibold tabular-nums text-forest"><NumberFlow value={pick.score} />% match</span>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <h3 className="font-display text-[22px] leading-tight">{d.name}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Heat level={d.heat} />
            <span className="rounded-full bg-paper/70 px-2 py-0.5 text-[12px] font-medium backdrop-blur">×{pick.qty}</span>
            {chips.map((c) => <span key={c} className="rounded-full bg-paper/70 px-2 py-0.5 text-[12px] font-medium backdrop-blur">{c}</span>)}
          </div>
                  </div>
      </button>
      <div className="p-3 pt-1">
        <button type="button" onClick={onAdd} className={`btn w-full ${inCart ? 'btn-ghost' : 'btn-soft'}`}>{inCart ? `✓ In order ×${inCart} · +${pick.qty}` : `Add ×${pick.qty} · ${rupees(d.price * pick.qty)}`}</button>
      </div>
    </motion.article>
  );
}
