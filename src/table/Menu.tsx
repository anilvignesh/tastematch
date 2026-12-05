import NumberFlow from '@number-flow/react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { canEat, match, reason, shareReason, type Pick } from '../../shared/match.ts';
import { MENU } from '../../shared/menu.ts';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import type { Course, Dish, Passport } from '../../shared/types.ts';
import { buzz } from '../lib/feedback.ts';
import { DishArt } from '../ui/DishArt.tsx';
import { Emoji } from '../ui/Emoji.tsx';
import { SwipeRow } from '../ui/SwipeRow.tsx';
import ClickSpark from '../ui/reactbits/ClickSpark.tsx';
import ShinyText from '../ui/reactbits/ShinyText.tsx';
import { MatchPill, rupees } from '../ui/bits.tsx';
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
    <ClickSpark sparkColor={['#E9A23B', '#C8432B', '#1F4D3A']} sparkCount={10} sparkRadius={22} duration={450}>
    <div className="flex flex-col gap-7">
      <button type="button" onClick={onAskBao} className="flex min-h-14 items-center gap-3 rounded-full border border-line bg-card px-5 text-left text-sub shadow-[0_8px_20px_-16px_rgba(27,26,23,.5)]">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8432B" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        Tell Bao what you're craving…
      </button>

      {hero.length > 0 && (
        <section aria-labelledby="hero-h" className="scroll-mt-24">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <div className="eyebrow"><ShinyText text={`Bao's top ${hero.length}`} color="#C8432B" shineColor="#F6D58E" speed={3} /></div>
              <h2 id="hero-h" className="font-display text-[28px] leading-none">{view.members.length > 1 ? `For all ${view.members.length} of you` : 'For you'}</h2>
            </div>
            <div className="flex gap-0.5 pb-1">{hero.map((h, i) => <button key={i} type="button" aria-label={`Show pick ${i + 1}: ${h.dish.name}`} onClick={() => embla?.scrollTo(i)} className="grid h-8 w-6 place-items-center"><span className={`h-1.5 rounded-full transition-all ${i === heroIdx ? 'w-5 bg-forest' : 'w-1.5 bg-line'}`} /></button>)}</div>
          </div>
          <div ref={emblaRef} className="-mx-5 overflow-hidden px-5 pb-2"><div className="flex gap-3">
            {hero.map((s, i) => <HeroCard key={s.dish.id} rank={i + 1} pick={s} view={view} line={shareReason(s.dish, people, s.scores)} inCart={cartQty(s.dish.id)} onOpen={() => setOpen(s.dish)} onAdd={() => { buzz('success'); quickAdd(s.dish, s.qty); }} />)}
          </div></div>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="share-h" className="scroll-mt-24">
          <div className="mb-3 flex items-end justify-between">
            <h2 id="share-h" className="font-display text-[24px] leading-none">Also to share</h2>
            {shareMissing.length > 0 && <button type="button" className="min-h-11 text-[14px] font-semibold text-forest" onClick={() => { buzz('success'); shareMissing.forEach((s) => setQty(s.dish.id, s.qty)); toast.success(`Added ${shareMissing.length} dishes for the table`); }}>Add all {view.menu.share.length}</button>}
          </div>
          <div ref={shareList} className="space-y-2">
            {rest.map((s, i) => (
              <SwipeRow key={s.dish.id} hint={i === 0} onOpen={() => setOpen(s.dish)} onAdd={() => quickAdd(s.dish, s.qty)} addLabel={`Add ${s.qty} ${s.dish.name}`}>
                <DishArt dish={s.dish} size={52} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="truncate font-semibold">{s.dish.name}</span>{cartQty(s.dish.id) > 0 && <InCart n={cartQty(s.dish.id)} />}</div>
                  <div className="truncate text-[13px] text-sub">{s.qty} {s.dish.course === 'Breads' ? 'pieces' : s.qty === 1 ? 'portion' : 'portions'} · {rupees(s.dish.price * s.qty)} · {shareReason(s.dish, people, s.scores)}</div>
                </div>
              </SwipeRow>
            ))}
          </div>
          {view.menu.hiddenForTable > 0 && <p className="mt-2 text-[13px] text-sub">{view.menu.hiddenForTable} dishes are kept out of sharing because someone's diet or allergies rule them out.</p>}
        </section>
      )}
      {view.menu.share.length === 0 && <p className="rounded-2xl bg-card p-4 text-sub">No dish suits everyone. See each person's picks below.</p>}

      <section aria-labelledby="each-h" className="scroll-mt-24">
        <h2 id="each-h" className="mb-3 font-display text-[24px] leading-none">For each of you</h2>
        <div className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 no-scrollbar">
          {view.menu.people.map((p) => {
            const m = view.members.find((x) => x.id === p.name);
            if (!m) return null;
            return (
              <div key={p.name} className="w-[80%] shrink-0 snap-start rounded-[24px] border border-line bg-card p-4">
                <div className="mb-2 flex items-center gap-2"><Avatar name={m.name} color={colorOf(view.members, m.id)} size={32} /><span className="font-semibold">{m.id === view.me ? 'You' : m.name}</span><span className="truncate text-[12px] text-sub">{m.persona}</span></div>
                {([['Best match', p.best], ['New for you', p.newForYou], ['To drink', p.drink]] as const).map(([label, pick]) => pick && (
                  <div key={label} className="flex items-center gap-3 border-t border-line py-2.5 first-of-type:border-0">
                    <button type="button" onClick={() => setOpen(pick.dish)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                      <DishArt dish={pick.dish} size={46} />
                      <div className="min-w-0 flex-1">
                        <div className={`text-[11px] font-semibold uppercase tracking-wider ${label === 'New for you' ? 'text-plum' : 'text-sub'}`}>{label}{label === 'New for you' && ' · Brave Bite +50'}</div>
                        <div className="truncate font-semibold">{pick.dish.name}</div>
                        {label === 'New for you' && <div className="text-[12px] text-sub">People with a passport like {m.id === view.me ? 'yours' : `${m.name}'s`} loved it</div>}
                      </div>
                    </button>
                    <span className="text-[13px] font-semibold tabular-nums text-forest">{pick.score}%</span>
                    <button type="button" aria-label={`Add ${pick.dish.name}`} onClick={() => { buzz('success'); quickAdd(pick.dish); }} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-forest active:scale-90">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                    </button>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
        {others.length === 0 && <p className="text-[13px] text-sub">Invite friends and their picks show up here too.</p>}
      </section>

      <section className="relative overflow-hidden rounded-[24px] bg-forest p-5 text-card">
        <Emoji name="sparkles" size={84} className="absolute -right-3 -top-3 opacity-90" />
        <div className="text-[13px] font-semibold uppercase tracking-wider text-card/70">Decision fatigue?</div>
        <div className="font-display text-[24px] leading-tight">Let Bao pick one of your top 5</div>
        {surprise && (
          <motion.button key={surprise.id} type="button" initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} onClick={() => setOpen(surprise)} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-card p-2.5 text-left text-ink">
            <DishArt dish={surprise} size={52} /><div className="flex-1"><div className="font-semibold">{surprise.name}</div><div className="text-[13px] text-sub">{reason(me, surprise)}</div></div><MatchPill score={match(me, surprise)} small />
          </motion.button>
        )}
        <button type="button" className="btn mt-3 w-full bg-saffron text-ink" onClick={() => { buzz(); const pool = mine.filter((d) => d.id !== surprise?.id); setSurprise(pool[Math.floor(Math.random() * pool.length)] ?? null); }}>{surprise ? 'Try another' : 'Surprise me'}</button>
      </section>

      <section aria-labelledby="full-h" className="scroll-mt-24">
        <h2 id="full-h" className="font-display text-[24px] leading-none">Full menu</h2>
        <p className="mb-1 mt-1 text-[13px] text-sub">Sorted by your match. {hiddenForMe} {hiddenForMe === 1 ? 'dish' : 'dishes'} hidden by your passport rules.</p>
        {COURSES.map((c) => {
          const items = MENU.filter((d) => d.course === c && canEat(me, d)).sort((a, b) => match(me, b) - match(me, a));
          if (!items.length) return null;
          return (
            <div key={c} className="mt-5">
              <h3 className="eyebrow mb-2">{c}</h3>
              <div className="space-y-1.5">
                {items.map((d) => (
                  <SwipeRow key={d.id} onOpen={() => setOpen(d)} onAdd={() => quickAdd(d)} addLabel={`Add ${d.name}`}>
                    <DishArt dish={d} size={40} />
                    <span className="min-w-0 flex-1"><span className="font-medium">{d.name}</span>{cartQty(d.id) > 0 && <InCart n={cartQty(d.id)} />}<span className="block text-[13px] text-sub">{rupees(d.price)}</span></span>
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

function HeroCard({ rank, pick, view, line, inCart, onOpen, onAdd }: { rank: number; pick: Pick; view: TableView; line: string; inCart: number; onOpen: () => void; onAdd: () => void }) {
  const d = pick.dish;
  return (
    <motion.article initial={{ opacity: 0, y: 24, rotate: rank === 2 ? 1.5 : -1.5 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: rank * 0.12, type: 'spring', stiffness: 120, damping: 16 }}
      className="relative min-w-0 flex-[0_0_84%] overflow-hidden rounded-[28px] border border-line bg-card">
      <button type="button" onClick={onOpen} className="block w-full text-left">
        <div className="relative flex h-[190px] items-center justify-center" style={{ background: `radial-gradient(120% 90% at 50% 20%, ${d.art.sauce}38, ${d.art.sauce}14 60%, #FBF8F1)` }}>
          <span className="absolute left-4 top-3 font-display text-[44px] leading-none text-ink/15">{rank}</span>
          <motion.div whileHover={{ rotate: 4, scale: 1.04 }}><DishArt dish={d} size={176} /></motion.div>
          <span className="absolute right-3 top-3 rounded-full bg-card/90 px-2.5 py-1 text-[13px] font-semibold tabular-nums backdrop-blur"><NumberFlow value={pick.score} />% table match</span>
        </div>
        <div className="px-4 pt-3">
          <div className="eyebrow">{d.course} · {pick.qty} {d.course === 'Breads' ? 'pieces' : pick.qty === 1 ? 'portion' : 'portions'}</div>
          <h3 className="mt-0.5 font-display text-[26px] leading-tight">{d.name}</h3>
          <p className="mt-1 text-[14px] text-sub">{line}</p>
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {view.members.map((m) => (
              <span key={m.id} className="inline-flex items-center gap-1 rounded-full bg-paper py-0.5 pl-0.5 pr-2 text-[12px] tabular-nums">
                <Avatar name={m.name} color={colorOf(view.members, m.id)} size={18} />{pick.scores[m.id]}%
              </span>
            ))}
          </div>
        </div>
      </button>
      <div className="p-4 pt-3">
        <button type="button" onClick={onAdd} className={`btn w-full ${inCart ? 'btn-ghost' : 'btn-primary'}`}>{inCart ? `In order ×${inCart} · add ${pick.qty} more` : `Add ${pick.qty} · ${rupees(d.price * pick.qty)}`}</button>
      </div>
    </motion.article>
  );
}
