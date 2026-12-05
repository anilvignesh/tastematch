import { allergensFor } from '../../shared/match.ts';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { CATALOGUE, buildPassport, simulateOrders, type Order } from '../../shared/imports.ts';
import type { Allergen, DietChoice } from '../../shared/types.ts';
import { DEMO_CODE, earn, getAccount, login, savePassport, useAccount, validMobile } from '../lib/account.ts';
import { buzz } from '../lib/feedback.ts';
import { Bao, BaoSays } from '../ui/Bao.tsx';
import { Chip, Dock, Screen, TopBar } from '../ui/bits.tsx';
import { PassportCard } from './PassportCard.tsx';

type Step = 'phone' | 'code' | 'name' | 'sources' | 'importing' | 'taste' | 'rules' | 'reveal';
const SOURCES = [
  { id: 'Zomato', letter: 'Z', color: '#C8432B', note: 'dishes and ratings' },
  { id: 'Swiggy', letter: 'S', color: '#E9A23B', note: 'dishes and ratings' },
  { id: 'Gmail', letter: '@', color: '#5E594F', note: 'restaurant bills only' },
];
const ALLERGENS: Allergen[] = ['dairy', 'gluten', 'nuts', 'peanuts', 'shellfish', 'egg', 'soy'];
const DIETS: DietChoice[] = ['Veg', 'Egg', 'Non-veg', 'Jain'];
const HEAT = ['No heat', 'Mild', 'Medium', 'Hot'];
const TASTE_SET = ['Chicken 65', 'Alfredo Pasta', 'Pani Puri', 'Pork Ribs BBQ', 'Chocolate Brownie', 'Ramen'];

const pageAnim = { initial: { opacity: 0, x: 24 }, animate: { opacity: 1, x: 0 }, exit: { opacity: 0, x: -24 }, transition: { duration: 0.22 } };

export function PassportFlow({ onDone, onCancel }: { onDone: () => void; onCancel?: () => void }) {
  const account = useAccount();
  const [step, setStep] = useState<Step>(account ? 'name' : 'phone');
  const [mobile, setMobile] = useState('');
  const [code, setCode] = useState('');
  const [codeErr, setCodeErr] = useState('');
  const [name, setName] = useState(account?.passport?.name ?? '');
  const [sources, setSources] = useState<string[]>(['Zomato', 'Swiggy']);
  const [orders, setOrders] = useState<Order[]>([]);
  const [diet, setDiet] = useState<DietChoice>(account?.passport?.diet ?? 'Non-veg');
  const [heat, setHeat] = useState(account?.passport?.heatMax ?? 2);
  const [allergies, setAllergies] = useState<Allergen[]>(account?.passport?.allergies ?? []);

  const back: Partial<Record<Step, Step | 'cancel'>> = { phone: 'cancel', code: 'phone', name: account ? 'cancel' : 'code', sources: 'name', taste: 'sources', rules: 'sources' };
  const goBack = () => { const b = back[step]; if (b === 'cancel') onCancel?.(); else if (b) setStep(b); };

  const sendCode = () => { if (validMobile(mobile)) setStep('code'); };
  const [check, setCheck] = useState<'idle' | 'ok' | 'bad'>('idle');
  const verify = (c: string) => {
    if (c.length !== 4 || check !== 'idle') return;
    if (c !== DEMO_CODE) {
      setCheck('bad'); setCodeErr("That code didn't match. Try again.");
      setTimeout(() => { setCode(''); setCheck('idle'); }, 650);
      return;
    }
    setCheck('ok'); setCodeErr(''); buzz('success');
    setTimeout(() => { login(mobile); setCheck('idle'); if (getAccount()?.passport) onDone(); else setStep('name'); }, 750);
  };
  const nameNext = () => { if (name.trim()) setStep('sources'); };
  const onEnter = (fn: () => void) => (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); fn(); } };

  const finish = () => {
    const p = buildPassport({ name: name.trim(), orders, diet, allergies, heatMax: heat, sources: orders.length && sources.length ? sources : [] });
    savePassport(p);
    earn(50, 'Passport holder');
    setStep('reveal');
  };

  return (
    <Screen>
      {step !== 'importing' && step !== 'reveal' && <TopBar onBack={back[step] && (back[step] !== 'cancel' || onCancel) ? goBack : undefined} title="Food passport" />}
      <AnimatePresence mode="wait">
        {step === 'phone' && (
          <motion.section key="phone" {...pageAnim} className="flex flex-1 flex-col gap-6">
            <BaoSays>Hi, I'm Bao. Let me learn your taste from what you already eat. No forms.</BaoSays>
            <h1 className="font-display text-[30px] leading-[1.05]">Your taste, ready at any restaurant.</h1>
            <label className="block">
              <span className="mb-2 block text-[14px] font-semibold">Mobile number</span>
              <div className="flex h-14 items-center gap-2 rounded-2xl border border-transparent bg-card px-4 focus-within:border-forest">
                <span className="text-sub">+91</span>
                <input autoFocus inputMode="numeric" enterKeyHint="go" onKeyDown={onEnter(sendCode)} autoComplete="tel-national" maxLength={10} value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))} className="h-full flex-1 bg-transparent text-[18px] tracking-wider outline-none" placeholder="98765 43210" aria-label="Mobile number" />
              </div>
            </label>
            <Dock><button type="button" className="btn btn-primary w-full" disabled={!validMobile(mobile)} onClick={sendCode}>Send code</button></Dock>
          </motion.section>
        )}
        {step === 'code' && (
          <motion.section key="code" {...pageAnim} className="flex flex-1 flex-col gap-6">
            <h1 className="font-display text-[28px] leading-[1.05]">Enter the code</h1>
            <p className="-mt-3 text-sub">Sent to +91 {mobile}. For this demo the code is <b className="text-ink">{DEMO_CODE}</b>.</p>
            <CodeBoxes code={code} check={check} onEnter={onEnter(() => verify(code))} onChange={(c) => { setCode(c); if (c.length === 4) verify(c); else if (c) setCodeErr(''); }} invalid={!!codeErr} />
            <p id="code-err" role="alert" className="-mt-3 min-h-5 text-[14px] font-bold text-[#d93a2b]">{codeErr}</p>
            {check === 'ok' && <p role="status" className="sr-only">Verified</p>}
            <Dock><button type="button" className="btn btn-primary w-full" disabled={code.length !== 4 || check !== 'idle'} onClick={() => verify(code)}>{check === 'ok' ? 'Verified ✓' : 'Verify'}</button></Dock>
          </motion.section>
        )}
        {step === 'name' && (
          <motion.section key="name" {...pageAnim} className="flex flex-1 flex-col gap-6">
            <BaoSays>What should your friends see at the table?</BaoSays>
            <label className="block">
              <span className="mb-2 block text-[14px] font-semibold">Your first name</span>
              <input autoFocus maxLength={20} enterKeyHint="next" onKeyDown={onEnter(nameNext)} value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" className="h-14 w-full rounded-2xl border border-transparent bg-card px-4 text-[18px] outline-none focus:border-forest" placeholder="Naomi" />
            </label>
            <Dock><button type="button" className="btn btn-primary w-full" disabled={!name.trim()} onClick={nameNext}>Next</button></Dock>
          </motion.section>
        )}
        {step === 'sources' && (
          <motion.section key="sources" {...pageAnim} className="flex flex-1 flex-col gap-5">
            <h1 className="font-display text-[28px] leading-[1.05]">Build it from what you already order</h1>
            <div className="space-y-3">
              {SOURCES.map((s) => {
                const on = sources.includes(s.id);
                const count = simulateOrders(account?.mobile ?? 'x', [s.id]).reduce((n, o) => n + o.times, 0);
                return (
                  <button type="button" key={s.id} role="switch" aria-checked={on} onClick={() => setSources(on ? sources.filter((x) => x !== s.id) : [...sources, s.id])}
                    className={`flex w-full items-center gap-3 rounded-2xl border bg-card p-3 text-left transition-colors ${on ? 'border-forest' : 'border-line'}`}>
                    <span className="grid h-11 w-11 place-items-center rounded-xl font-display text-[20px] text-on" style={{ background: s.color }}>{s.letter}</span>
                    <span className="flex-1"><span className="block font-semibold">{s.id}</span><span className="text-[13px] text-sub">{s.id === 'Gmail' ? s.note : `${count} sample orders · ${s.note}`}</span></span>
                    <span className={`relative h-7 w-12 rounded-full transition-colors ${on ? 'bg-forest' : 'bg-line'}`}><motion.span layout className="absolute top-1 h-5 w-5 rounded-full bg-card" style={{ left: on ? 24 : 4 }} /></span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-3 text-[13px]">
              <div className="rounded-2xl bg-forest-soft p-3"><div className="mb-1 font-semibold text-forest">Bao reads</div>Dish names, how often, your ratings</div>
              <div className="rounded-2xl bg-chilli-soft p-3"><div className="mb-1 font-semibold text-chilli">Never stored</div>Name, email, address, payment details</div>
            </div>
            <p className="text-[12px] text-sub">Demo: imports are simulated with sample orders. Nothing connects to these apps.</p>
            <Dock>
              <button type="button" className="btn btn-primary w-full" disabled={!sources.length} onClick={() => { setOrders(simulateOrders(account?.mobile ?? name, sources)); setStep('importing'); }}>Build my passport</button>
              <button type="button" className="mt-2 min-h-11 w-full text-[15px] font-semibold text-chilli underline underline-offset-4" onClick={() => setStep('taste')}>No order history? Taste 6 dishes instead</button>
            </Dock>
          </motion.section>
        )}
        {step === 'importing' && <Importing key="importing" orders={orders} onDone={() => setStep('rules')} />}
        {step === 'taste' && <TasteTest key="taste" onDone={(o) => { setOrders(o); setSources([]); setStep('rules'); }} />}
        {step === 'rules' && (
          <motion.section key="rules" {...pageAnim} className="flex flex-1 flex-col gap-6">
            <BaoSays mood="thinking">Last bit. These rules apply everywhere, every time.</BaoSays>
            <Group label="I eat">{DIETS.map((d) => <Chip key={d} active={diet === d} onClick={() => { setDiet(d); setAllergies((xs) => xs.filter((x) => allergensFor(d, ALLERGENS).includes(x))); }}>{d === 'Egg' ? 'Eggetarian' : d}</Chip>)}</Group>
            <Group label="Heat I enjoy">{HEAT.map((h, i) => <Chip key={h} active={heat === i} tone="chilli" onClick={() => setHeat(i)}>{h}</Chip>)}</Group>
            <Group label="Hide dishes with">{allergensFor(diet, ALLERGENS).map((a) => <Chip key={a} active={allergies.includes(a)} tone="chilli" onClick={() => setAllergies(allergies.includes(a) ? allergies.filter((x) => x !== a) : [...allergies, a])}>{a[0].toUpperCase() + a.slice(1)}</Chip>)}</Group>
            <Dock><button type="button" className="btn btn-primary w-full" onClick={finish}>Show my passport</button></Dock>
          </motion.section>
        )}
        {step === 'reveal' && account?.passport && <Reveal key="reveal" onDone={onDone} />}
      </AnimatePresence>
    </Screen>
  );
}

const Group = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <fieldset><legend className="mb-2 text-[14px] font-semibold">{label}</legend><div className="flex flex-wrap gap-2">{children}</div></fieldset>
);

function Importing({ orders, onDone }: { orders: Order[]; onDone: () => void }) {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (shown >= orders.length) { const t = setTimeout(onDone, 900); return () => clearTimeout(t); }
    const t = setTimeout(() => setShown((n) => n + 1), 220);
    return () => clearTimeout(t);
  }, [shown, orders.length, onDone]);
  const total = orders.slice(0, shown).reduce((n, o) => n + o.times, 0);
  return (
    <motion.section {...pageAnim} className="flex flex-1 flex-col items-center gap-5 pt-6 text-center">
      <Bao mood="eating" tummy={orders.length ? shown / orders.length : 1} size={140} label="Bao reading your orders" />
      <h1 className="font-display text-[26px] leading-tight">Reading your orders…</h1>
      <p className="-mt-3 tabular-nums text-sub" aria-live="polite">{total} orders, {shown} dishes</p>
      <ul className="w-full space-y-2 text-left">
        <AnimatePresence initial={false} mode="popLayout">
          {orders.slice(Math.max(0, shown - 5), shown).reverse().map((o) => (
            <motion.li key={o.dish} layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center justify-between rounded-xl bg-card px-4 py-2.5">
              <span>{o.dish}</span><span className="text-[13px] text-sub">{o.cuisine} · ×{o.times}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </motion.section>
  );
}

function TasteTest({ onDone }: { onDone: (o: Order[]) => void }) {
  const items = useMemo(() => TASTE_SET.map((n) => CATALOGUE.find((c) => c[0] === n)!), []);
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<Order[]>([]);
  const pick = (times: number) => {
    const c = items[i];
    const next = times ? [...picked, { dish: c[0], cuisine: c[1], times }] : picked;
    if (i + 1 >= items.length) onDone(next.length ? next : [{ dish: c[0], cuisine: c[1], times: 1 }]);
    else { setPicked(next); setI(i + 1); }
  };
  const c = items[i];
  return (
    <motion.section {...pageAnim} className="flex flex-1 flex-col gap-5">
      <BaoSays>Quick taste test. How do you feel about these?</BaoSays>
      <div className="text-[13px] font-semibold text-sub">{i + 1} of {items.length}</div>
      <AnimatePresence mode="wait">
        <motion.div key={c[0]} initial={{ opacity: 0, rotate: -2, y: 20 }} animate={{ opacity: 1, rotate: 0, y: 0 }} exit={{ opacity: 0, x: -60, rotate: -6 }} className="rounded-[28px] border border-transparent bg-card p-6 text-center">
          <div className="eyebrow">{c[1]}</div>
          <div className="mt-2 font-display text-[28px] leading-tight">{c[0]}</div>
        </motion.div>
      </AnimatePresence>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className="btn btn-ghost" onClick={() => pick(0)}>Not for me</button>
        <button type="button" className="btn btn-ghost" onClick={() => pick(1)}>It's fine</button>
        <button type="button" className="btn btn-primary" onClick={() => pick(4)}>Love it</button>
      </div>
    </motion.section>
  );
}

function Reveal({ onDone }: { onDone: () => void }) {
  const account = useAccount();
  const p = account!.passport!;
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    confetti({ particleCount: 90, spread: 70, origin: { y: 0.3 }, colors: ['#ff7439', '#f9c5a6', '#ffd6ea', '#27241b'] });
  }, []);
  return (
    <motion.section {...pageAnim} className="flex flex-1 flex-col gap-5">
      <BaoSays mood="happy" tummy={1}>You're a <b>{p.persona}</b>! +50 points for your first passport.</BaoSays>
      <PassportCard p={p} />
      <Dock><button type="button" className="btn btn-primary w-full" onClick={onDone}>Done</button></Dock>
    </motion.section>
  );
}

const GREEN = '#2f9e5b';
const RED = '#d93a2b';

/** Four code boxes over one real input. Green and a short pause when right; red and a shake when wrong. */
function CodeBoxes({ code, check, invalid, onChange, onEnter }: { code: string; check: 'idle' | 'ok' | 'bad'; invalid: boolean; onChange: (c: string) => void; onEnter: (e: React.KeyboardEvent) => void }) {
  const still = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  return (
    <motion.div className="relative" animate={check === 'bad' && !still ? { x: [0, -10, 10, -8, 8, -4, 0] } : { x: 0 }} transition={{ duration: 0.45 }}>
      <input autoFocus inputMode="numeric" enterKeyHint="go" autoComplete="one-time-code" maxLength={4} value={code} readOnly={check !== 'idle'}
        onKeyDown={onEnter} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 4))}
        aria-label="4-digit code" aria-invalid={invalid} aria-describedby="code-err"
        className="peer absolute inset-0 z-10 h-full w-full cursor-text opacity-0" />
      <div aria-hidden="true" className="grid grid-cols-4 gap-2.5">
        {[0, 1, 2, 3].map((i) => {
          const d = code[i] ?? '';
          const active = check === 'idle' && i === Math.min(code.length, 3);
          const tone = check === 'ok' ? { borderColor: GREEN, background: `${GREEN}1f`, color: GREEN } : check === 'bad' ? { borderColor: RED, background: `${RED}14`, color: RED } : undefined;
          return (
            <motion.div key={i} style={tone}
              animate={check === 'ok' && !still ? { scale: [1, 1.08, 1] } : { scale: 1 }} transition={{ delay: i * 0.06, duration: 0.3 }}
              className={`grid h-16 place-items-center rounded-2xl border-2 bg-card text-[28px] font-bold transition-colors duration-200 ${tone ? '' : active ? 'border-forest peer-focus:border-forest' : 'border-transparent'}`}>
              {check === 'ok' && i === 3 ? <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}>{d}</motion.span> : d}
            </motion.div>
          );
        })}
      </div>
      {check === 'ok' && (
        <motion.div initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex items-center justify-center gap-1.5 text-[14px] font-bold" style={{ color: GREEN }} aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.35 }} /></svg>
          Verified
        </motion.div>
      )}
    </motion.div>
  );
}
