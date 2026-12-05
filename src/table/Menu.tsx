import NumberFlow from '@number-flow/react';
import { useAutoAnimate } from '@formkit/auto-animate/react';
import useEmblaCarousel from 'embla-carousel-react';
import { motion } from 'motion/react';
import { useMemo, useState } from 'react';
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

const COURSES: Course[] = ['Starters', 'Mains', 'Rice', 'Breads', 'Desserts', 'Drinks'];

export function Menu({ view, me, send, onAskBao }: { view: TableView; me: Passport; send: (m: ClientMsg) => void; onAskBao: () => void }) {
  const [open, setOpen] = useState<Dish | null>(null);
  const [surprise, setSurprise] = useState<Dish | null>(null);
  const [emblaRef] = useEmblaCarousel({ align: 'start', containScroll: 'trimSnaps' });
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

  const [course, setCourse] = useState<Course | 'All'>('All');
  const shown = COURSES.filter((c) => course === 'All' || c === course);

  return (
    <ClickSpark sparkColor={['#ff7439', '#f9c5a6', '#27241b']} sparkCount={10} sparkRadius={22} duration={450}>
    <div className="flex flex-col">
      <button type="button" onClick={onAskBao} className="rise flex h-14 items-center gap-2.5 rounded-2xl bg-card py-2 pl-3.5 pr-2.5 text-left">
        <span className="whitespace-nowrap text-[14px] font-bold text-sub">Ask Bao:</span>
        <span className="min-w-0 flex-1 truncate text-[15px] text-[var(--placeholder)]">“spicy, no fish”…</span>
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[var(--solid)] text-[var(--on-solid)]">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><line x1="12" y1="18" x2="12" y2="21" /></svg>
        </span>
      </button>

      {hero.length > 0 && (
        <section aria-labelledby="hero-h" className="mt-6 scroll-mt-24">
          <div className="mb-3.5">
            <h2 id="hero-h" className="text-[28px] font-bold leading-8 tracking-[-1px]">Bao’s top {hero.length}</h2>
            <div className="text-[13px] leading-4 text-sub">{view.members.length > 1 ? `For all ${view.members.length} of you` : 'For you'}</div>
          </div>
          <div ref={emblaRef} className="-mx-5 overflow-hidden px-5 pb-1"><div className="flex gap-3">
            {hero.map((s, i) => <HeroCard key={s.dish.id} rank={i + 1} pick={s} line={shareReason(s.dish, people, s.scores)} inCart={cartQty(s.dish.id)} onOpen={() => setOpen(s.dish)} onAdd={() => { buzz('success'); quickAdd(s.dish, s.qty); }} />)}
          </div></div>
        </section>
      )}

      {rest.length > 0 && (
        <section aria-labelledby="share-h" className="mt-[30px] scroll-mt-24">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 id="share-h" className="text-[28px] font-bold leading-8 tracking-[-1px]">To share</h2>
            {shareMissing.length > 0 && <button type="button" className="min-h-11 whitespace-nowrap text-[14px] font-bold text-forest" onClick={() => { buzz('success'); shareMissing.forEach((s) => setQty(s.dish.id, s.qty)); toast.success(`Added ${shareMissing.length} dishes for the table`); }}>Add all {view.menu.share.length}</button>}
          </div>
          <div ref={shareList} className="grid grid-cols-2 gap-2.5">
            {rest.map((s) => {
              const n = cartQty(s.dish.id);
              return (
                <article key={s.dish.id} className="flex flex-col rounded-3xl bg-card p-2.5">
                  <button type="button" onClick={() => setOpen(s.dish)} className="block text-left">
                    <div className="relative h-[112px] overflow-hidden rounded-2xl bg-line">
                      <DishHero dish={s.dish} className="absolute inset-0" />
                      <span className="absolute left-2 top-2 rounded-lg bg-[var(--tag)] px-2 py-[3px] text-[11px] font-bold leading-[14px] text-ink">{TAG[s.dish.diet]}</span>
                      <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-forest text-[11px] font-bold text-on">{s.score}%</span>
                    </div>
                    <div className="px-0.5 pt-2.5">
                      <h3 className="text-[17px] font-bold leading-5 tracking-[-0.4px]">{s.dish.name}</h3>
                      <div className="mt-0.5 text-[12px] leading-4 text-sub">×{s.qty} for table{n > 0 && <span className="font-bold text-forest"> · {n} in order</span>}</div>
                    </div>
                  </button>
                  <div className="mt-auto flex items-center justify-between gap-2 px-0.5 pt-2.5">
                    <span className="flex items-center gap-1.5 text-[14px] font-bold text-[var(--sub)]">{rupees(s.dish.price * s.qty)}<Heat level={s.dish.heat} /></span>
                    <PlusButton label={`Add ${s.qty} ${s.dish.name}`} added={n > 0} onClick={() => { buzz('success'); quickAdd(s.dish, s.qty); }} />
                  </div>
                </article>
              );
            })}
          </div>
          {view.menu.hiddenForTable > 0 && <p className="mt-3 text-right text-[12px] leading-4 text-[var(--hidden-note)]">{view.menu.hiddenForTable} hidden for diets &amp; allergies</p>}
        </section>
      )}
      {view.menu.share.length === 0 && <p className="mt-6 rounded-2xl bg-card p-4 text-sub">Nothing suits everyone. Pick per person below.</p>}

      <section aria-labelledby="each-h" className="relative z-[2] -mx-5 mt-9 scroll-mt-24 rounded-tl-[28px] bg-[var(--sheet)] px-5 pb-10 pt-7 text-[var(--on-sheet)]">
        <h2 id="each-h" className="mb-3.5 text-[28px] font-bold leading-8 tracking-[-1px]">Just for you{others.length ? ' all' : ''}</h2>
        {view.menu.people.map((p, gi) => {
          const m = view.members.find((x) => x.id === p.name);
          if (!m) return null;
          const picks = ([['Best', p.best], ['New', p.newForYou], ['Drink', p.drink]] as const).filter(([, pk]) => pk);
          return (
            <div key={p.name} className={gi === 0 ? 'mt-3.5' : 'mt-5'}>
              <h3 className="mb-2.5 text-[20px] font-bold leading-6">{m.id === view.me ? 'You' : m.name}</h3>
              <div className="-mx-5 flex snap-x snap-mandatory gap-2.5 overflow-x-auto px-5 pb-0.5 no-scrollbar">
                {picks.map(([label, pick]) => (
                  <article key={label} className="flex w-[156px] shrink-0 snap-start flex-col rounded-[22px] bg-[var(--sheet-card)] p-2.5">
                    <button type="button" onClick={() => setOpen(pick!.dish)} className="block text-left">
                      <div className="relative h-[92px] overflow-hidden rounded-[14px] bg-line">
                        <DishHero dish={pick!.dish} className="absolute inset-0" />
                        <span className={`absolute left-2 top-2 rounded-lg px-2 py-[3px] text-[11px] font-bold leading-[14px] text-[var(--tag-sheet-ink)] ${label === 'New' ? 'bg-[var(--tag-sheet-deep)]' : 'bg-[var(--tag-sheet)]'}`}>{label === 'New' ? 'New to you' : label}</span>
                        <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-[var(--sheet-match-bg)] text-[11px] font-bold tabular-nums text-[#ff7439]">{pick!.score}%</span>
                      </div>
                      <h4 className="px-0.5 pt-2.5 text-[15px] font-bold leading-[18px] tracking-[-0.4px] line-clamp-2">{pick!.dish.name}</h4>
                    </button>
                    <div className="mt-auto flex items-center justify-between gap-2 px-0.5 pt-2.5">
                      <span className="text-[14px] font-bold text-[var(--sheet-price)]">{rupees(pick!.dish.price)}</span>
                      <PlusButton label={`Add ${pick!.dish.name}`} added={cartQty(pick!.dish.id) > 0} light onClick={() => { buzz('success'); quickAdd(pick!.dish); }} />
                    </div>
                  </article>
                ))}
              </div>
            </div>
          );
        })}
      </section>

      <div className="relative z-[3] -mx-5 -mt-4 rounded-tl-[28px] bg-paper px-5 pt-7">
        <section className="mb-[30px] rounded-[28px] bg-peach px-5 py-6 text-center">
          <h2 className="text-[26px] font-bold leading-[30px] tracking-[-0.8px]">Can’t decide?</h2>
          <button type="button" className="mt-3.5 h-11 rounded-xl bg-[var(--solid)] px-6 text-[15px] font-bold text-[var(--on-solid)] active:scale-[.97]" onClick={() => { buzz(); const pool = mine.filter((d) => d.id !== surprise?.id); setSurprise(pool[Math.floor(Math.random() * pool.length)] ?? null); }}>{surprise ? 'Again' : 'Surprise me'}</button>
          {surprise && (
            <motion.div key={surprise.id} initial={{ rotateX: 90, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} className="mt-3.5 flex items-center justify-between gap-2.5 rounded-2xl bg-card py-3 pl-3.5 pr-3 text-left">
              <button type="button" onClick={() => setOpen(surprise)} className="min-w-0 flex-1 text-left">
                <div className="text-[15px] font-bold">{surprise.name}</div>
                <div className="text-[12px] text-sub">{match(me, surprise)}% match · {rupees(surprise.price)}</div>
              </button>
              <PlusButton label={`Add ${surprise.name}`} added={cartQty(surprise.id) > 0} onClick={() => { buzz('success'); quickAdd(surprise); }} />
            </motion.div>
          )}
        </section>

        <section aria-labelledby="full-h" className="scroll-mt-24">
          <div className="mb-3.5 flex items-baseline justify-between gap-3">
            <h2 id="full-h" className="text-[28px] font-bold leading-8 tracking-[-1px]">Full menu</h2>
            {hiddenForMe > 0 && <span className="text-[13px] leading-4 text-sub">{hiddenForMe} hidden</span>}
          </div>
          <div role="group" aria-label="Filter by course" className="-mx-5 mb-[18px] flex gap-2 overflow-x-auto px-5 no-scrollbar">
            {(['All', ...COURSES] as const).map((c) => (
              <button key={c} type="button" aria-pressed={course === c} onClick={() => { buzz(); setCourse(c); }} className={`h-8 shrink-0 rounded-full px-3.5 text-[13px] font-bold ${course === c ? 'bg-[var(--solid)] text-[var(--on-solid)]' : 'bg-line text-ink'}`}>{c}</button>
            ))}
          </div>
          {shown.map((c) => {
            const items = MENU.filter((d) => d.course === c && canEat(me, d)).sort((a, b) => match(me, b) - match(me, a));
            if (!items.length) return null;
            return (
              <div key={c} className="mb-[22px]">
                <h3 className="mb-2.5 text-[15px] font-bold leading-5 tracking-[-0.2px] text-sub">{c}</h3>
                <div className="flex flex-col gap-2.5">
                  {items.map((d) => (
                    <SwipeRow key={d.id} onOpen={() => setOpen(d)} onAdd={() => quickAdd(d)} addLabel={`Add ${d.name}`}>
                      <DishArt dish={d} size={64} />
                      <span className="min-w-0 flex-1">
                        <span className="text-[16px] font-bold leading-5 tracking-[-0.3px]">{d.name}</span>{cartQty(d.id) > 0 && <InCart n={cartQty(d.id)} />}
                        <span className="mt-1 flex flex-wrap items-center gap-2 text-[13px] leading-4 text-[var(--sub)]">{rupees(d.price)}<Heat level={d.heat} /><MatchPill score={match(me, d)} small /></span>
                      </span>
                    </SwipeRow>
                  ))}
                </div>
              </div>
            );
          })}
        </section>
      </div>
      <DishSheet dish={open} me={me} inCart={open ? cartQty(open.id) : 0} onClose={() => setOpen(null)} onSet={(q) => { if (open) { setQty(open.id, q); buzz('success'); } }} />
    </div>
    </ClickSpark>
  );
}

const TAG: Record<Dish['diet'], string> = { veg: 'Veg', egg: 'Egg', nonveg: 'Non-veg' };

const InCart = ({ n }: { n: number }) => <motion.span key={n} initial={{ scale: 1.6 }} animate={{ scale: 1 }} className="ml-2 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-forest px-[5px] align-[2px] text-[11px] font-bold leading-none text-on">×{n}</motion.span>;

/** Round + that adds a dish. Turns dark once the dish is in the order. */
function PlusButton({ label, added, light = false, onClick }: { label: string; added: boolean; light?: boolean; onClick: () => void }) {
  const tone = added ? 'bg-[var(--solid)] text-[var(--on-solid)]' : light ? 'bg-[var(--on-sheet)] text-[var(--sheet-plus)]' : 'bg-forest text-on';
  return (
    <button type="button" aria-label={label} onClick={onClick} className="-m-1.5 grid h-11 w-11 shrink-0 place-items-center">
      <span className={`grid h-8 w-8 place-items-center rounded-full transition-transform duration-200 active:rotate-90 active:scale-90 ${tone}`}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
      </span>
    </button>
  );
}

const HERO_BG = ['bg-peach', 'bg-pink', 'bg-card'];

function HeroCard({ rank, pick, line, inCart, onOpen, onAdd }: { rank: number; pick: Pick; line: string; inCart: number; onOpen: () => void; onAdd: () => void }) {
  const d = pick.dish;
  return (
    <motion.article initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: (rank - 1) * 0.1, duration: 0.6, ease: 'easeOut' }}
      className={`group relative flex min-h-[318px] min-w-0 flex-[0_0_84%] flex-col justify-between overflow-hidden rounded-[28px] p-[18px] ${HERO_BG[(rank - 1) % 3]}`}>
      {rank === 1 && (
        <svg className="pointer-events-none absolute -bottom-3 -right-3 h-[170px] w-[170px] transition-transform duration-200 group-hover:translate-x-1 group-hover:-translate-y-1" viewBox="0 0 160 160" fill="none" aria-hidden="true">
          <rect x="34" y="34" width="116" height="116" rx="28" stroke="var(--accent-deep)" strokeWidth="1.5" opacity="0.45" />
          <rect x="54" y="54" width="96" height="96" rx="24" stroke="var(--accent-deep)" strokeWidth="1.5" opacity="0.55" />
          <rect x="74" y="74" width="76" height="76" rx="20" stroke="var(--accent-deep)" strokeWidth="1.5" opacity="0.65" />
        </svg>
      )}
      {rank === 2 && (
        <svg className="pointer-events-none absolute -bottom-3 -right-3 h-[170px] w-[170px]" viewBox="0 0 160 160" fill="none" aria-hidden="true">
          <circle cx="110" cy="110" r="56" fill="var(--art-1)" /><circle cx="80" cy="126" r="40" fill="var(--art-2)" />
        </svg>
      )}
      <button type="button" onClick={onOpen} className="relative z-[1] block text-left" aria-label={`${d.name}, ${pick.score}% table match`}>
        <div className="flex items-start justify-between gap-3">
          <span className="inline-flex h-[26px] items-center rounded-lg bg-[var(--rank)] px-2.5 text-[13px] font-bold">#{rank}</span>
          <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full text-[14px] font-bold leading-none ${rank === 2 ? 'bg-[var(--solid)] text-[var(--on-solid)]' : 'bg-forest text-on'}`}><span><NumberFlow value={pick.score} />%</span></span>
        </div>
        <div className="relative my-3 h-[132px] overflow-hidden rounded-[20px]"><DishHero dish={d} className="absolute inset-0 transition-transform duration-200 group-hover:scale-[1.03]" /></div>
        <h3 className="text-[28px] font-bold leading-[31px] tracking-[-1px]">{d.name}</h3>
        <p className="mt-1 text-[14px] leading-[19px] opacity-[.82]">{line}</p>
      </button>
      <div className="relative z-[1]">
        <button type="button" onClick={onAdd} className={`mt-3.5 inline-flex h-9 min-w-28 items-center justify-center rounded-xl px-4 text-[14px] font-bold active:scale-[.97] ${inCart ? 'bg-forest text-on' : 'bg-[var(--solid)] text-[var(--on-solid)]'}`}>{inCart ? `✓ In order ×${inCart} · +${pick.qty}` : `Add ×${pick.qty} · ${rupees(d.price * pick.qty)}`}</button>
      </div>
    </motion.article>
  );
}
