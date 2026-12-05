import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import { RESTAURANT } from '../../shared/menu.ts';
import type { TableView } from '../../shared/protocol.ts';
import { GUEST, useAccount } from '../lib/account.ts';
import { buzz } from '../lib/feedback.ts';
import { useTable } from '../lib/net.ts';
import { PassportCard } from '../passport/PassportCard.tsx';
import { PassportFlow } from '../passport/PassportFlow.tsx';
import { Bao, type BaoMood } from '../ui/Bao.tsx';
import { BaoBar } from '../ui/BaoBar.tsx';
import { Dock, Screen } from '../ui/bits.tsx';
import { AskBao } from './AskBao.tsx';
import { GuestStart } from './GuestStart.tsx';
import type { Passport } from '../../shared/types.ts';
import { Lobby } from './Lobby.tsx';
import { Menu } from './Menu.tsx';
import { Order } from './Order.tsx';
import { Avatar, colorOf, passportOf } from './shared.tsx';

type Tab = 'table' | 'menu' | 'order';

/** Where this diner is in the visit: 0 joined, 1 picked, 2 ordered, 3 rated. */
function progress(v: TableView): number {
  const ordered = [...new Set(v.orders.flatMap((o) => o.lines.map((l) => l.dishId)))];
  if (ordered.length && v.me && ordered.every((id) => v.ratings[id]?.[v.me!] !== undefined)) return 3;
  if (v.orders.length) return 2;
  if (v.cart.length) return 1;
  return 0;
}

export function TablePage({ code }: { code: string }) {
  const account = useAccount();
  const { view, status, send } = useTable(code);
  const [tab, setTab] = useState<Tab>('table');
  const [asking, setAsking] = useState(false);
  const [building, setBuilding] = useState(false);
  const lastEvent = useRef<number | null>(null);
  // A guest can pick a vibe before the table has loaded. Hold the join and send it once we are live.
  const [pendingJoin, setPendingJoin] = useState<Passport | null>(null);
  useEffect(() => {
    if (!pendingJoin || !view || status !== 'live') return;
    if (!view.members.some((m) => m.id === view.me) && view.members.length < 8) send({ t: 'join', passport: pendingJoin });
    setPendingJoin(null);
  }, [pendingJoin, view, status, send]);

  // Live moments: show what others at the table just did.
  useEffect(() => {
    if (!view) return;
    const evs = view.events;
    if (lastEvent.current === null) { lastEvent.current = evs.at(-1)?.id ?? 0; return; }
    for (const e of evs) {
      if (e.id <= lastEvent.current) continue;
      if (e.who === view.me) continue;
      const m = view.members.find((x) => x.id === e.who);
      buzz();
      toast(e.text, { icon: m ? <Avatar name={m.name} color={colorOf(view.members, m.id)} size={22} /> : <Bao size={22} mood="happy" />, duration: 2600 });
    }
    lastEvent.current = evs.at(-1)?.id ?? lastEvent.current;
  }, [view]);

  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab, asking]);

  if (status === 'busy') return <Screen><p className="pt-20 text-center text-sub">Every table is full right now. Try again in a minute.</p></Screen>;
  if (building) return <PassportFlow onDone={() => setBuilding(false)} onCancel={() => setBuilding(false)} />;
  if (!account?.passport) return account ? <PassportFlow onDone={() => {}} /> : <GuestStart code={code} onFull={() => setBuilding(true)} onPick={setPendingJoin} />;
  if (!view) return <Screen><div className="flex flex-1 flex-col items-center justify-center gap-3"><Bao mood="thinking" size={110} /><p className="text-sub">Finding your table…</p></div></Screen>;

  const meMember = view.members.find((m) => m.id === view.me);
  if (!meMember) {
    return (
      <Screen>
        <div className="flex flex-col gap-5">
          <div className="flex items-center gap-3"><Bao size={64} mood="happy" /><div><div className="eyebrow">Table {view.code}</div><h1 className="font-display text-[22px] leading-[1.02] whitespace-nowrap">{RESTAURANT.name}</h1></div></div>
          {view.members.length > 0 && (
            <div className="flex items-center gap-2 text-[14px] text-sub">
              <div className="flex -space-x-2">{view.members.map((m) => <Avatar key={m.id} name={m.name} color={colorOf(view.members, m.id)} size={28} />)}</div>
              {view.members.map((m) => m.name).join(', ')} {view.members.length === 1 ? 'is' : 'are'} already here
            </div>
          )}
          <PassportCard p={account.passport} compact guest={account.mobile === GUEST} />
          <p className="text-[13px] text-sub">🔒 Table sees name, taste and food rules only</p>
        </div>
        <Dock>
          <button type="button" className="btn btn-primary w-full" disabled={view.members.length >= 8} onClick={() => { buzz('success'); send({ t: 'join', passport: account.passport! }); }}>{view.members.length >= 8 ? 'This table is full' : account.mobile === GUEST ? 'Join as a guest' : 'Join with my passport'}</button>
          <button type="button" className="mt-1 min-h-11 w-full text-[14px] font-semibold text-sub" onClick={() => setBuilding(true)}>{account.mobile === GUEST ? 'Build my real passport instead' : 'Rebuild my passport'}</button>
        </Dock>
      </Screen>
    );
  }

  const me = passportOf(meMember);
  const cartCount = view.cart.reduce((n, l) => n + l.qty, 0);
  const step = progress(view);
  const n = view.members.length;
  const unseen = view.orders.some((o) => !o.seen);
  const [mood, line]: [BaoMood, string] = asking ? ['listening', 'Tell me what you feel like eating'] :
    step === 3 ? ['happy', 'Tummy full. Your passport just got smarter.'] :
    step === 2 ? (unseen ? ['eating', 'Order sent. Waiting for the kitchen…'] : (view.orders.some((o) => o.served) ? ['happy', 'Food is here! Tell me how it was.'] : ['happy', 'Kitchen is cooking. Rate it once it lands.'])) :
    step === 1 ? ['happy', `${cartCount} in the order so far. Looking good.`] :
    tab === 'menu' ? ['idle', n > 1 ? `Sorted for all ${n} of you. Swipe right to add.` : 'Sorted for you. Swipe right to add.'] :
    n > 1 ? ['happy', `${n} passports in. I know what you'll all love.`] : ['hungry', 'Invite your table, or start with the menu.'];

  return (
    <Screen>
      <BaoBar step={step} mood={mood} line={line} title={RESTAURANT.name} eyebrow={`Table ${view.code}`} offline={status !== 'live'} />
      {asking ? (
        <AskBao view={view} send={send} onClose={(added) => { setAsking(false); setTab(added ? 'order' : 'menu'); }} />
      ) : (
        <>
          <nav aria-label="Table sections" className="sticky top-0 z-20 -mx-5 mb-5 bg-paper/90 px-5 py-2 backdrop-blur">
            <div className="relative grid grid-cols-3 rounded-full border border-line bg-card p-1">
              {(['table', 'menu', 'order'] as Tab[]).map((t) => (
                <button key={t} type="button" aria-current={tab === t ? 'page' : undefined} onClick={() => { buzz(); setTab(t); }} className="relative z-10 min-h-11 rounded-full text-[15px] font-semibold">
                  {tab === t && <motion.span layoutId="tab" className="absolute inset-0 -z-10 rounded-full bg-forest" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <span className={tab === t ? 'text-card' : 'text-ink'}>{t === 'table' ? 'Table' : t === 'menu' ? 'Menu' : 'Order'}</span>
                  {t === 'order' && cartCount > 0 && <motion.span key={cartCount} initial={{ scale: 1.8 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 15 }} className="ml-1.5 inline-block rounded-full bg-chilli px-1.5 text-[12px] text-card">{cartCount}</motion.span>}
                </button>
              ))}
            </div>
          </nav>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
              {tab === 'table' && <Lobby view={view} send={send} onMenu={() => setTab('menu')} />}
              {tab === 'menu' && <Menu view={view} me={me} send={send} onAskBao={() => setAsking(true)} />}
              {tab === 'order' && <Order view={view} send={send} onMenu={() => setTab('menu')} />}
            </motion.div>
          </AnimatePresence>
          {tab === 'menu' && cartCount > 0 && <Dock><button type="button" className="btn btn-primary w-full" onClick={() => setTab('order')}>Review order · {cartCount} {cartCount === 1 ? 'item' : 'items'}</button></Dock>}
        </>
      )}
    </Screen>
  );
}
