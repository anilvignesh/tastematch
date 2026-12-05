import NumberFlow from '@number-flow/react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import { buzz } from '../lib/feedback.ts';
import { Emoji, personaEmoji } from '../ui/Emoji.tsx';
import { Radar } from '../ui/Radar.tsx';
import { Dock } from '../ui/bits.tsx';
import { Avatar, DEMO_FRIENDS, colorOf } from './shared.tsx';

export function Lobby({ view, send, onMenu }: { view: TableView; send: (m: ClientMsg) => void; onMenu: () => void }) {
  const [invite, setInvite] = useState(false);
  const link = `${location.origin}/t/${view.code}`;
  const names = new Set(view.members.map((m) => m.name.replace(/ \d+$/, '')));
  const nextFriend = DEMO_FRIENDS.find((f) => !names.has(f.name));
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Join my table on TasteMatch', url: link }); return; } catch { /* cancelled */ } }
    setInvite((v) => !v);
  };
  const n = view.members.length;
  // Merge reveal: when someone new joins, their taste flies into the table graph.
  const seen = useRef<Set<string> | null>(null);
  const [arrival, setArrival] = useState<{ id: string; name: string } | null>(null);
  useEffect(() => {
    const ids = new Set(view.members.map((m) => m.id));
    if (seen.current) {
      const fresh = view.members.find((m) => !seen.current!.has(m.id) && m.id !== view.me);
      if (fresh) {
        setArrival({ id: fresh.id, name: fresh.name });
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) confetti({ particleCount: 40, spread: 50, startVelocity: 25, origin: { y: 0.55 }, colors: [colorOf(view.members, fresh.id), '#E9A23B'] });
        const t = setTimeout(() => setArrival(null), 2600);
        seen.current = ids;
        return () => clearTimeout(t);
      }
    }
    seen.current = ids;
  }, [view.members, view.me]);
  const ring = 2 * Math.PI * 34;
  return (
    <div className="flex flex-col gap-4">
      <section aria-label="People at this table" className="rounded-[28px] bg-card p-4">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-display text-[26px] leading-none">The table</h2>
          <span className="font-display text-[18px] text-sub">{n}/8</span>
        </div>
        <ul className="grid grid-cols-4 gap-x-2 gap-y-4">
          <AnimatePresence initial={false}>
            {view.members.map((m) => {
              const removable = (m.id === view.me || m.friendOf === view.me) && m.friendOf;
              return (
                <motion.li key={m.id} layout initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }} className="relative flex flex-col items-center gap-1.5">
                  <div className="relative">
                    <div className="rounded-full border-[3px] p-[2px]" style={{ borderColor: colorOf(view.members, m.id) }}><Avatar name={m.name} color={colorOf(view.members, m.id)} size={58} dim={!m.online && !m.friendOf} /></div>
                    <Emoji name={personaEmoji(m.persona)} size={28} label={m.persona} className="absolute -bottom-1 -right-2" />
                    {m.online && !m.friendOf && <span className="absolute left-0 top-0 h-3.5 w-3.5 rounded-full border-[3px] border-card bg-saffron" aria-label="online" />}
                    {removable && <button type="button" onClick={() => send({ t: 'remove', memberId: m.id })} aria-label={`Remove ${m.name}`} className="absolute -right-2 -top-2 grid h-7 w-7 place-items-center rounded-full bg-line text-[14px] font-bold">×</button>}
                  </div>
                  <span className="max-w-full truncate text-[14px] font-semibold">{m.id === view.me ? 'You' : m.name}</span>
                  <span className="flex flex-col items-center gap-0.5 whitespace-nowrap" aria-label={`${m.diet}${m.allergies.length ? `, no ${m.allergies.join(', ')}` : ''}`}>
                    {m.diet === 'Veg' && <Emoji name="leafy_green" size={16} />}
                    {m.diet === 'Jain' && <span className="rounded-md bg-saffron-soft px-1 text-[10px] font-bold text-saffron">JAIN</span>}
                    {m.diet === 'Egg' && <span className="rounded-md bg-forest-soft px-1 text-[10px] font-bold text-forest">NO MEAT</span>}
                    {m.allergies.length > 0 && <span className="rounded-md bg-chilli-soft px-1 text-[10px] font-bold text-chilli" title={`No ${m.allergies.join(', ')}`}>NO {m.allergies[0].toUpperCase()}{m.allergies.length > 1 ? ' +' + (m.allergies.length - 1) : ''}</span>}
                  </span>
                </motion.li>
              );
            })}
          </AnimatePresence>
          {n < 8 && (
            <li className="flex flex-col items-center gap-1.5">
              <button type="button" onClick={share} aria-label="Invite friends" className="grid h-[64px] w-[64px] place-items-center rounded-full border-2 border-dashed border-forest text-[30px] font-bold text-forest active:scale-90">+</button>
              <span className="text-[14px] font-semibold text-forest">Invite</span>
            </li>
          )}
          {nextFriend && n < 8 && (
            <li className="flex flex-col items-center gap-1.5">
              <button type="button" onClick={() => { buzz(); send({ t: 'friend', passport: nextFriend }); }} aria-label="Add a demo friend" className="grid h-[64px] w-[64px] place-items-center rounded-full border-2 border-dashed border-line active:scale-90"><Emoji name="sparkles" size={30} /></button>
              <span className="text-[14px] font-semibold text-sub">Demo</span>
            </li>
          )}
        </ul>
        <AnimatePresence>
          {invite && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl bg-paper p-4">
                <div className="rounded-2xl bg-ink p-3"><QRCodeSVG value={link} size={168} bgColor="#FFF6EA" fgColor="#120E0C" /></div>
                <b className="font-display text-[22px] tracking-widest">{view.code}</b>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {n > 0 && (
        <section aria-label="Table taste" className="relative overflow-hidden rounded-[28px] bg-card p-4">
          <AnimatePresence>
            {arrival && (
              <motion.div key={arrival.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="absolute inset-x-4 bottom-4 z-10 flex items-center gap-2 rounded-full bg-ink px-3 py-2 text-[14px] font-semibold text-paper shadow-lg" role="status">
                <Avatar name={arrival.name} color={colorOf(view.members, arrival.id)} size={24} />{arrival.name}'s taste landed
              </motion.div>
            )}
          </AnimatePresence>
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[26px] leading-none">Our taste</h2>
            <div className="relative h-[84px] w-[84px]" role="img" aria-label={`Table harmony ${view.menu.harmony}%`}>
              <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90"><circle cx="40" cy="40" r="34" fill="none" stroke="#3A2E25" strokeWidth="8" /><motion.circle cx="40" cy="40" r="34" fill="none" stroke="#3DDC97" strokeWidth="8" strokeLinecap="round" strokeDasharray={ring} initial={false} animate={{ strokeDashoffset: ring * (1 - view.menu.harmony / 100) }} /></svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="font-display text-[22px] leading-none"><NumberFlow value={view.menu.harmony} suffix="%" /></span><span className="text-[10px] font-bold uppercase tracking-wider text-sub">harmony</span></div>
            </div>
          </div>
          <motion.div className="flex justify-center" animate={arrival ? { scale: [1, 1.05, 1] } : {}} transition={{ duration: 0.8, delay: 0.3 }}><Radar layers={view.members.map((m) => ({ taste: m.dna, name: m.name, color: colorOf(view.members, m.id) }))} size={290} /></motion.div>
        </section>
      )}
      {view.me && (
        <button type="button" className="min-h-11 w-full text-[14px] font-semibold text-sub underline underline-offset-4"
          onClick={() => { send({ t: 'remove', memberId: view.me! }); location.assign('/'); }}>
          Leave this table{view.members.some((m) => m.friendOf === view.me) ? ' (your demo friends leave too)' : ''}
        </button>
      )}
      <Dock><button type="button" className="btn btn-primary w-full" onClick={onMenu}>Show our menu →</button></Dock>
    </div>
  );
}
