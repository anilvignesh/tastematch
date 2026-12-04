import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { RESTAURANT } from '../../shared/menu.ts';
import { useAccount } from '../lib/account.ts';
import { useTable } from '../lib/net.ts';
import { PassportCard } from '../passport/PassportCard.tsx';
import { PassportFlow } from '../passport/PassportFlow.tsx';
import { Bao, BaoSays } from '../ui/Bao.tsx';
import { Dock, Screen } from '../ui/bits.tsx';
import { AskBao } from './AskBao.tsx';
import { Lobby } from './Lobby.tsx';
import { Menu } from './Menu.tsx';
import { Order } from './Order.tsx';
import { passportOf } from './shared.tsx';

type Tab = 'table' | 'menu' | 'order';

export function TablePage({ code }: { code: string }) {
  const account = useAccount();
  const { view, status, send } = useTable(code);
  const [tab, setTab] = useState<Tab>('table');
  const [asking, setAsking] = useState(false);
  const [building, setBuilding] = useState(false);

  if (status === 'busy') return <Screen><BaoSays mood="hungry">Every table is full right now. Try again in a minute.</BaoSays></Screen>;
  if (!account?.passport || building) return <PassportFlow onDone={() => setBuilding(false)} onCancel={account?.passport ? () => setBuilding(false) : undefined} />;
  if (!view) return <Screen><div className="flex flex-1 flex-col items-center justify-center gap-3"><Bao mood="thinking" size={110} /><p className="text-sub">Finding your table…</p></div></Screen>;

  const meMember = view.members.find((m) => m.id === view.me);
  if (!meMember) {
    return (
      <Screen>
        <Header code={view.code} />
        <div className="flex flex-col gap-5">
          <BaoSays>Welcome to {RESTAURANT.name}! Bring your passport to table {view.code} and the menu sorts itself.</BaoSays>
          {view.members.length > 0 && <p className="text-[14px] text-sub">Already here: {view.members.map((m) => m.name).join(', ')}</p>}
          <PassportCard p={account.passport} compact />
          <p className="text-[13px] text-sub">The table sees your name, taste and food rules. Never your number or order history.</p>
        </div>
        <Dock>
          <button type="button" className="btn btn-primary w-full" disabled={view.members.length >= 8} onClick={() => send({ t: 'join', passport: account.passport! })}>{view.members.length >= 8 ? 'This table is full' : 'Join with my passport'}</button>
          <button type="button" className="mt-1 min-h-11 w-full text-[14px] font-semibold text-sub" onClick={() => setBuilding(true)}>Rebuild my passport</button>
        </Dock>
      </Screen>
    );
  }

  const me = passportOf(meMember);
  const cartCount = view.cart.reduce((n, l) => n + l.qty, 0);
  return (
    <Screen>
      <Header code={view.code} offline={status !== 'live'} />
      {asking ? (
        <AskBao view={view} send={send} onClose={() => { setAsking(false); setTab('order'); }} />
      ) : (
        <>
          <nav aria-label="Table sections" className="sticky top-0 z-20 -mx-5 mb-5 bg-paper/90 px-5 py-2 backdrop-blur">
            <div className="relative grid grid-cols-3 rounded-full border border-line bg-card p-1">
              {(['table', 'menu', 'order'] as Tab[]).map((t) => (
                <button key={t} type="button" aria-current={tab === t ? 'page' : undefined} onClick={() => setTab(t)} className="relative z-10 min-h-11 rounded-full text-[15px] font-semibold">
                  {tab === t && <motion.span layoutId="tab" className="absolute inset-0 -z-10 rounded-full bg-forest" transition={{ type: 'spring', stiffness: 400, damping: 34 }} />}
                  <span className={tab === t ? 'text-card' : 'text-ink'}>{t === 'table' ? 'Table' : t === 'menu' ? 'Menu' : 'Order'}</span>
                  {t === 'order' && cartCount > 0 && <span className="ml-1.5 rounded-full bg-chilli px-1.5 text-[12px] text-card">{cartCount}</span>}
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

function Header({ code, offline = false }: { code: string; offline?: boolean }) {
  return (
    <header className="mb-3 flex items-center justify-between">
      <div>
        <div className="eyebrow">Table {code}</div>
        <div className="font-display text-[20px] leading-tight">{RESTAURANT.name}</div>
      </div>
      {offline && <span role="status" className="rounded-full bg-saffron-soft px-3 py-1 text-[12px] font-semibold">Reconnecting…</span>}
    </header>
  );
}
