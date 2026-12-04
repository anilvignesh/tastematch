import NumberFlow from '@number-flow/react';
import confetti from 'canvas-confetti';
import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useRef, useState } from 'react';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import { buzz } from '../lib/feedback.ts';
import { Emoji, personaEmoji } from '../ui/Emoji.tsx';
import { Radar } from '../ui/Radar.tsx';
import { Bar, Dock } from '../ui/bits.tsx';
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
  return (
    <div className="flex flex-col gap-5">

      <section aria-label="People at this table" className="rounded-[28px] border border-line bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-[22px]">At the table</h2>
          <span className="text-[13px] text-sub">{n} of 8</span>
        </div>
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {view.members.map((m) => (
              <motion.li key={m.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3">
                <div className="relative"><Avatar name={m.name} color={colorOf(view.members, m.id)} dim={!m.online && !m.friendOf} /><Emoji name={personaEmoji(m.persona)} size={20} className="absolute -bottom-1 -right-1" />{m.online && !m.friendOf && <span className="absolute -left-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-card bg-[#3E8E5E]" aria-label="online" />}</div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold">{m.name}{m.id === view.me && <span className="font-normal text-sub"> (you)</span>}{m.friendOf && <span className="ml-1 rounded bg-saffron-soft px-1.5 py-0.5 text-[11px] font-semibold">demo friend</span>}</div>
                  <div className="truncate text-[13px] text-sub">{m.persona} · {m.diet}{m.allergies.length ? ` · no ${m.allergies.join(', ')}` : ''}</div>
                </div>
                {(m.id === view.me || m.friendOf === view.me) && m.friendOf && (
                  <button type="button" onClick={() => send({ t: 'remove', memberId: m.id })} className="min-h-11 px-2 text-[13px] font-semibold text-sub" aria-label={`Remove ${m.name}`}>Remove</button>
                )}
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" onClick={share} className="btn btn-ghost min-h-12 px-3 text-[15px] whitespace-nowrap">Invite friends</button>
          <button type="button" disabled={!nextFriend || n >= 8} onClick={() => { if (nextFriend) { buzz(); send({ t: 'friend', passport: nextFriend }); } }} className="btn btn-ghost min-h-12 px-3 text-[15px] whitespace-nowrap disabled:opacity-40">Add demo friend</button>
        </div>
        <AnimatePresence>
          {invite && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl bg-paper p-4">
                <QRCodeSVG value={link} size={160} bgColor="#F5EFE3" fgColor="#1B1A17" />
                <div className="text-[13px] text-sub">Scan, or open <b className="text-ink">{link.replace(/^https?:\/\//, '')}</b></div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {n > 0 && (
        <section aria-label="Table taste graph" className="relative overflow-hidden rounded-[28px] border border-line bg-card p-4">
          <AnimatePresence>
            {arrival && (
              <motion.div key={arrival.id} initial={{ opacity: 0, y: -16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} className="absolute inset-x-4 top-4 z-10 flex items-center gap-2 rounded-full bg-ink px-3 py-2 text-[14px] font-semibold text-card shadow-lg" role="status">
                <Avatar name={arrival.name} color={colorOf(view.members, arrival.id)} size={24} />{arrival.name}'s taste just landed
              </motion.div>
            )}
          </AnimatePresence>
          <h2 className="font-display text-[22px]">Your table's taste</h2>
          <p className="text-[14px] text-sub">Every passport, laid on top of each other.</p>
          <motion.div className="flex justify-center" animate={arrival ? { scale: [1, 1.05, 1] } : {}} transition={{ duration: 0.8, delay: 0.3 }}><Radar layers={view.members.map((m) => ({ taste: m.dna, name: m.name, color: colorOf(view.members, m.id) }))} size={270} /></motion.div>
          <div className="mb-4 flex flex-wrap justify-center gap-3 text-[13px]">
            {view.members.map((m) => <span key={m.id} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(view.members, m.id) }} />{m.name}</span>)}
          </div>
          <div className="mb-1.5 flex justify-between text-[14px]"><span className="font-semibold">Table harmony</span><span className="font-display text-[22px] leading-none tabular-nums"><NumberFlow value={view.menu.harmony} suffix="%" /></span></div>
          <Bar value={view.menu.harmony} color="#E9A23B" label="Table harmony" />
          <p className="mt-2 text-[13px] text-sub">For each person, their best match among the dishes to share, averaged across the table.</p>
        </section>
      )}
      <Dock><button type="button" className="btn btn-primary w-full" onClick={onMenu}>See our table menu</button></Dock>
    </div>
  );
}
