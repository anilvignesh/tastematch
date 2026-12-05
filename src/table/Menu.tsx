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
import { Emoji, personaEmoji } from '../ui/Emoji.tsx';
import { SwipeRow } from '../ui/SwipeRow.tsx';
import ClickSpark from '../ui/reactbits/ClickSpark.tsx';
import ShinyText from '../ui/reactbits/ShinyText.tsx';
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
      <button type="button" onClick={onAskBao} className="flex min-h-16 items-center gap-3 rounded-[22px] border-2 border-chilli/60 bg-card px-5 text-left text-[17px] font-semibold text-ink">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C8432B" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
        Ask Bao: “spicy, no fish”…
      </button>

      {hero.length > 0 && (
        <section aria-labelledby="hero-h" className="scroll-mt-24">
          <div className="mb-3 flex items-end justify-between">
            <div>
              <div className="eyebrow"><ShinyText text={`Bao's top ${hero.length}`} color="#FFB020" shineColor="#FFF6EA" speed={3} /></div>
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
            <h2 id="share-h" className="font-display text-[26px] leading-none">To share</h2>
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
        <h2 id="each-h" className="mb-3 font-display text-[26px] leading-none">Just for you{others.length ? ' all' : ''}</h2>
        <div className="space-y-4">
          {view.menu.people.map((p) => {
            const m = view.members.find((x) => x.id === p.name);
            if (!m) return null;
            const picks = ([['Best', p.best, 'crown'], ['New', p.newForYou, 'compass'], ['Drink', p.drink, 'tropical_drink']] as const).filter(([, pk]) => pk);
            return (
              <div key={p.name}>
                <div className="mb-2 flex items-center gap-2"><Avatar name={m.name} color={colorOf(view.members, m.id)} size={28} /><span className="font-display text-[18px]">{m.id === view.me ? 'You' : m.name}</span><Emoji name={personaEmoji(m.persona)} size={22} label={m.persona} /></div>
                <div className="-mx-5 flex gap-2.5 overflow-x-auto px-5 pb-1 no-scrollbar">
                  {picks.map(([label, pick, icon]) => (
                    <div key={label} className="relative w-[150px] shrink-0 overflow-hidden rounded-[22px] bg-card">
                      <button type="button" onClick={() => setOpen(pick!.dish)} className="block w-full text-left">
                        <DishHero dish={pick!.dish} className="h-[150px]" />
                        <span className={`absolute left-2 top-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-bold ${label === 'New' ? 'bg-plum text-paper' : 'bg-paper/80 text-ink'}`}><Emoji name={icon} size={16} />{label}{label === 'New' && ' +50'}</span>
                        <span className="absolute right-2 top-2 rounded-full bg-forest px-2 py-0.5 text-[12px] font-bold tabular-nums text-paper">{pick!.score}%</span>
                        <span className="absolute inset-x-2 top-[112px] line-clamp-2 font-display text-[16px] leading-tight">{pick!.dish.name}</span>
                      </button>
                      <button type="button" aria-label={`Add ${pick!.dish.name}`} onClick={() => { buzz('success'); quickAdd(pick!.dish); }} className="m-2 mt-1 flex h-10 w-[calc(100%-16px)] items-center justify-center rounded-xl bg-paper text-[15px] font-bold text-forest active:translate-y-0.5">+ {rupees(pick!.dish.price)}</button>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="relative overflow-hidden rounded-[28px] bg-plum p-4 text-paper">
        <Emoji name="sparkles" size={92} className="absolute -right-4 -top-4 opacity-90" />
        <div className="font-display text-[26px] leading-tight">Can't decide?</div>
        {surprise && (
          <motion.button key={surprise.id} type="button" initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} onClick={() => setOpen(surprise)} className="mt-3 flex w-full items-center gap-3 rounded-2xl bg-paper p-2 text-left text-ink">
            <DishArt dish={surprise} size={64} /><span className="flex-1 font-display text-[18px] leading-tight">{surprise.name}</span><MatchPill score={match(me, surprise)} small />
          </motion.button>
        )}
        <button type="button" className="btn mt-3 w-full bg-paper font-display text-[19px] text-ink shadow-[0_6px_0_#0006]" onClick={() => { buzz(); const pool = mine.filter((d) => d.id !== surprise?.id); setSurprise(pool[Math.floor(Math.random() * pool.length)] ?? null); }}>🎲 {surprise ? 'Again' : 'Surprise me'}</button>
      </section>

      <section aria-labelledby="full-h" className="scroll-mt-24">
        <div className="flex items-baseline justify-between"><h2 id="full-h" className="font-display text-[26px] leading-none">Full menu</h2>{hiddenForMe > 0 && <span className="text-[13px] font-semibold text-sub">🔒 {hiddenForMe} hidden</span>}</div>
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

function HeroCard({ rank, pick, view, line, inCart, onOpen, onAdd }: { rank: number; pick: Pick; view: TableView; line: string; inCart: number; onOpen: () => void; onAdd: () => void }) {
  const d = pick.dish;
  const chips = line.split(' · ');
  return (
    <motion.article initial={{ opacity: 0, y: 24, rotate: rank === 2 ? 2 : -2 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: rank * 0.12, type: 'spring', stiffness: 120, damping: 16 }}
      className="relative min-w-0 flex-[0_0_86%] overflow-hidden rounded-[30px] bg-card">
      <button type="button" onClick={onOpen} className="relative block h-[380px] w-full text-left" aria-label={`${d.name}, ${pick.score}% table match`}>
        <DishHero dish={d} className="absolute inset-0" />
        <span className="absolute left-4 top-3 font-display text-[64px] leading-none text-ink/90 [text-shadow:0_4px_20px_rgba(0,0,0,.6)]">{rank}</span>
        <span className="absolute right-3 top-3 flex flex-col items-center rounded-2xl bg-forest px-3 py-1.5 text-paper shadow-[0_4px_0_#B97700]">
          <span className="font-display text-[26px] leading-none tabular-nums"><NumberFlow value={pick.score} />%</span>
          <span className="text-[10px] font-bold uppercase tracking-wider">match</span>
        </span>
        <div className="absolute inset-x-0 bottom-0 p-4">
          <h3 className="font-display text-[30px] leading-[1.02]">{d.name}</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Heat level={d.heat} />
            <span className="rounded-full bg-paper/70 px-2.5 py-1 text-[13px] font-semibold backdrop-blur">×{pick.qty}</span>
            {chips.map((c) => <span key={c} className="rounded-full bg-paper/70 px-2.5 py-1 text-[13px] font-semibold backdrop-blur">{c}</span>)}
          </div>
          <div className="mt-2.5 flex -space-x-1.5">
            {view.members.map((m) => (
              <span key={m.id} className="relative" title={`${m.name} ${pick.scores[m.id]}%`}>
                <Avatar name={m.name} color={colorOf(view.members, m.id)} size={30} />
                <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded bg-paper px-1 text-[10px] font-bold tabular-nums">{pick.scores[m.id]}</span>
              </span>
            ))}
          </div>
        </div>
      </button>
      <div className="p-3 pt-1">
        <button type="button" onClick={onAdd} className={`btn w-full ${inCart ? 'btn-ghost' : 'btn-primary'}`}>{inCart ? `✓ In order ×${inCart} · +${pick.qty}` : `Add ×${pick.qty} · ${rupees(d.price * pick.qty)}`}</button>
      </div>
    </motion.article>
  );
}
