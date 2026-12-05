import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { isEmptyWish, parseWish, rankForWish, type Wish } from '../../shared/bao.ts';
import { MENU } from '../../shared/menu.ts';
import type { ClientMsg, MemberView, TableView } from '../../shared/protocol.ts';
import type { Dish } from '../../shared/types.ts';
import { SAMPLE_WISHES, useListen } from '../lib/speech.ts';
import { Bao } from '../ui/Bao.tsx';
import { DishArt } from '../ui/DishArt.tsx';
import { Dock, MatchPill, rupees } from '../ui/bits.tsx';
import { Avatar, colorOf, passportOf } from './shared.tsx';

interface Turn { member: MemberView; text: string; wish: Wish; pick?: { dish: Dish; score: number; why: string } }

/** Ask Bao: one voice feature for everyone. Alone, or with friends who have no phone, taking turns. */
/** onClose(added): added = dishes went into the order (show the Order tab); otherwise go back to the menu. */
export function AskBao({ view, send, onClose }: { view: TableView; send: (m: ClientMsg) => void; onClose: (added?: boolean) => void }) {
  const me = view.members.find((m) => m.id === view.me)!;
  // People on their own phone ask Bao themselves. Only friends I added (no phone) take a turn on mine.
  const noPhone = view.members.filter((m) => m.friendOf === me.id);
  const [order, setOrder] = useState<MemberView[] | null>(noPhone.length ? null : [me]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [handoff, setHandoff] = useState(false);
  const idx = turns.length;
  const done = order && idx >= order.length;

  if (!order) {
    return (
      <Shell onClose={() => onClose()}>
        <Bao mood="idle" size={120} />
        <h1 className="text-center font-display text-[26px] leading-tight">Who's asking?</h1>
        <div className="mt-2 grid w-full gap-3">
          <button type="button" className="btn btn-ghost w-full" onClick={() => setOrder([me])}>Just me</button>
          <button type="button" className="btn btn-primary w-full" onClick={() => setOrder([me, ...noPhone])}>Me + {noPhone.length === 1 ? noPhone[0].name : `${noPhone.length} friends`}, taking turns</button>
        </div>
        <p className="text-center text-[13px] text-sub">For friends without their own phone. Everyone else can ask Bao on theirs.</p>
      </Shell>
    );
  }
  if (done) return <Reveal view={view} turns={turns} send={send} onClose={onClose} />;
  if (handoff) {
    const next = order[idx];
    return (
      <Shell onClose={() => onClose()}>
        <Avatar name={next.name} color={colorOf(view.members, next.id)} size={88} />
        <h1 className="text-center font-display text-[26px] leading-tight">Pass the phone to {next.name}</h1>
        <p className="text-center text-sub">The last wish stays secret until the reveal.</p>
        <Dock><button type="button" className="btn btn-primary w-full" onClick={() => setHandoff(false)}>I'm {next.name}</button></Dock>
      </Shell>
    );
  }
  return (
    <TurnView key={order[idx].id} member={order[idx]} turnNo={idx + 1} total={order.length} onClose={() => onClose()}
      sample={SAMPLE_WISHES[idx % SAMPLE_WISHES.length]}
      onCaptured={(text, wish) => {
        const pick = rankForWish(passportOf(order[idx]), wish, MENU)[0];
        const next = [...turns, { member: order[idx], text, wish, pick }];
        setTurns(next);
        if (next.length < order.length) setHandoff(true);
      }} />
  );
}

function Shell({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 pt-2">
      <button type="button" onClick={onClose} className="self-end min-h-11 px-2 text-[15px] font-semibold text-sub">Close</button>
      {children}
    </div>
  );
}

function TurnView({ member, turnNo, total, sample, onCaptured, onClose }: { member: MemberView; turnNo: number; total: number; sample: string; onCaptured: (t: string, w: Wish) => void; onClose: () => void }) {
  const l = useListen();
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [phase, setPhase] = useState<'ready' | 'understanding' | 'captured'>('ready');
  const wish = parseWish(l.text);
  useEffect(() => {
    if (l.state !== 'done') return;
    setPhase('understanding');
    const t = setTimeout(() => setPhase('captured'), 900);
    return () => clearTimeout(t);
  }, [l.state]);
  const mood = l.state === 'listening' ? 'listening' : phase === 'understanding' ? 'thinking' : phase === 'captured' ? (isEmptyWish(wish) ? 'hungry' : 'happy') : 'idle';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold text-sub">{total > 1 ? `${member.name}'s turn · ${turnNo} of ${total}` : 'Ask Bao'}</span>
        <button type="button" onClick={() => { l.cancel(); onClose(); }} className="min-h-11 px-2 text-[15px] font-semibold text-sub">Cancel</button>
      </div>
      <div className="relative overflow-hidden rounded-[32px] bg-forest px-5 pb-6 pt-5 text-card">
        <div className="flex justify-center"><Bao mood={mood} size={130} /></div>
        <div className="mt-2 min-h-[84px] text-center" aria-live="polite">
          {l.state === 'idle' && phase === 'ready' && !typing && <p className="font-display text-[24px] leading-snug">What are you craving{total > 1 ? `, ${member.name}` : ''}?</p>}
          {l.state === 'listening' && <p className="font-display text-[24px] leading-snug">{l.text || 'Listening…'}</p>}
          {phase === 'understanding' && <p className="font-display text-[22px] leading-snug">Picking out the food words…</p>}
          {phase === 'captured' && (
            <>
              <p className="text-[15px] text-card/80">"{l.text}"</p>
              <div className="mt-3 flex flex-wrap justify-center gap-2">
                {isEmptyWish(wish) ? <span className="text-[15px]">I didn't catch any food words. Try "creamy, not spicy".</span> : wish.chips.map((c) => <motion.span key={c} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="rounded-full bg-saffron px-3 py-1 text-[14px] font-semibold text-ink">{c}</motion.span>)}
              </div>
            </>
          )}
          {l.state === 'error' && phase === 'ready' && <p className="text-[15px]">I didn't hear anything. Tap the mic and try again, or type it.</p>}
        </div>
        {l.state === 'listening' && (
          <div className="mt-2 flex items-center justify-center gap-1" aria-hidden="true">
            {Array.from({ length: 12 }, (_, i) => <motion.span key={i} className="w-1 rounded-full bg-saffron" animate={{ height: [6, 10 + ((i * 7) % 22), 6] }} transition={{ duration: 0.7, repeat: Infinity, delay: i * 0.05 }} />)}
            <span className="ml-3 text-[13px] tabular-nums text-card/70">0:{String(l.seconds).padStart(2, '0')}</span>
          </div>
        )}
        {l.simulated && <p className="mt-2 text-center text-[13px] font-semibold text-paper/80">Mic unavailable here, so Bao is playing a sample request.</p>}
      </div>

      {typing && phase === 'ready' && (
        <form onSubmit={(e) => { e.preventDefault(); if (draft.trim()) l.setTyped(draft.trim()); }} className="flex gap-2">
          <input autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={120} placeholder="e.g. light veg under 300" aria-label="Type what you want" className="h-14 flex-1 rounded-2xl border border-line bg-card px-4 text-[16px] outline-none focus:border-forest" />
          <button type="submit" className="btn btn-primary" disabled={!draft.trim()}>Go</button>
        </form>
      )}
      <Dock>
        <AnimatePresence mode="wait">
          {phase === 'captured' ? (
            <motion.div key="cap" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-2 gap-2">
              <button type="button" className="btn btn-ghost" onClick={() => { l.cancel(); setPhase('ready'); setTyping(false); setDraft(''); }}>Say it again</button>
              <button type="button" className="btn btn-primary" disabled={isEmptyWish(wish)} onClick={() => onCaptured(l.text, wish)}>{total > 1 && turnNo < total ? 'Next person' : 'See my picks'}</button>
            </motion.div>
          ) : l.state === 'listening' ? (
            <motion.div key="lis" className="grid grid-cols-2 gap-2"><button type="button" className="btn btn-ghost" onClick={l.cancel}>Cancel</button><button type="button" className="btn btn-primary" onClick={l.stop}>Done</button></motion.div>
          ) : (
            <motion.div key="rdy" className="flex flex-col items-center gap-1">
              <button type="button" aria-label="Tap to speak" onClick={() => { setTyping(false); l.start(sample); }} className="grid h-20 w-20 place-items-center rounded-full bg-chilli text-card shadow-[0_12px_30px_-10px_rgba(200,67,43,.8)] active:scale-95">
                <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
              </button>
              {!typing && <button type="button" className="min-h-11 text-[15px] font-semibold text-forest underline underline-offset-4" onClick={() => setTyping(true)}>Type instead</button>}
              {!l.supported && <p className="text-[12px] text-sub">First time: your browser asks for the mic. Bao only listens while the mic is red.</p>}
            </motion.div>
          )}
        </AnimatePresence>
      </Dock>
    </div>
  );
}

function Reveal({ view, turns, send, onClose }: { view: TableView; turns: Turn[]; send: (m: ClientMsg) => void; onClose: (added?: boolean) => void }) {
  const picks = turns.filter((t) => t.pick);
  const total = picks.reduce((s, t) => s + t.pick!.dish.price, 0);
  const addAll = () => {
    const qty = new Map<number, number>();
    for (const t of picks) qty.set(t.pick!.dish.id, (qty.get(t.pick!.dish.id) ?? 0) + 1);
    for (const [id, q] of qty) send({ t: 'cart', dishId: id, qty: (view.cart.find((l) => l.dishId === id)?.qty ?? 0) + q });
    onClose(true);
  };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3"><Bao mood="happy" size={72} /><h1 className="font-display text-[26px] leading-tight">{turns.length > 1 ? 'Everyone gets a match' : 'Your pick'}</h1></div>
      {turns.map((t, i) => (
        <motion.div key={t.member.id} initial={{ opacity: 0, y: 20, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: i * 0.25 }} className="rounded-[24px] border border-line bg-card p-4">
          <div className="flex items-center gap-2"><Avatar name={t.member.name} color={colorOf(view.members, t.member.id)} size={28} /><span className="font-semibold">{t.member.name}</span><span className="truncate text-[13px] italic text-sub">"{t.text}"</span></div>
          {t.pick ? (
            <div className="mt-3 flex items-center gap-3">
              <DishArt dish={t.pick.dish} size={64} />
              <div className="flex-1"><div className="font-display text-[20px] leading-tight">{t.pick.dish.name}</div><div className="text-[13px] text-sub">{t.pick.why} · {rupees(t.pick.dish.price)}</div></div>
              <MatchPill score={t.pick.score} small />
            </div>
          ) : <p className="mt-2 text-[14px] text-sub">Nothing fits that wish and {t.member.name}'s passport. Try the table menu.</p>}
        </motion.div>
      ))}
      <Dock>
        {picks.length > 0 ? <button type="button" className="btn btn-primary w-full" onClick={addAll}>Add all to order · {rupees(total)}</button> : <button type="button" className="btn btn-primary w-full" onClick={() => onClose()}>Back to the menu</button>}
      </Dock>
    </div>
  );
}
