import { AnimatePresence, motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import type { ClientMsg, TableView } from '../../shared/protocol.ts';
import { BaoSays } from '../ui/Bao.tsx';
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
  return (
    <div className="flex flex-col gap-5">
      <BaoSays mood={n > 1 ? 'happy' : 'idle'} tummy={0.2}>
        {n > 1 ? <>Your passports are in. I can see what <b>everyone</b> will love.</> : <>Invite your table. Each passport makes my picks better.</>}
      </BaoSays>

      <section aria-label="People at this table" className="rounded-[28px] border border-line bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-[22px]">At the table</h2>
          <span className="text-[13px] text-sub">{n} of 8</span>
        </div>
        <ul className="space-y-2">
          <AnimatePresence initial={false}>
            {view.members.map((m) => (
              <motion.li key={m.id} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3">
                <Avatar name={m.name} color={colorOf(view.members, m.id)} dim={!m.online && !m.friendOf} />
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
          <button type="button" disabled={!nextFriend || n >= 8} onClick={() => nextFriend && send({ t: 'friend', passport: nextFriend })} className="btn btn-ghost min-h-12 px-3 text-[15px] whitespace-nowrap disabled:opacity-40">Add demo friend</button>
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
        <section aria-label="Table taste graph" className="rounded-[28px] border border-line bg-card p-4">
          <h2 className="font-display text-[22px]">Your table's taste</h2>
          <p className="text-[14px] text-sub">Every passport, laid on top of each other.</p>
          <div className="flex justify-center"><Radar layers={view.members.map((m) => ({ taste: m.dna, name: m.name, color: colorOf(view.members, m.id) }))} size={270} /></div>
          <div className="mb-4 flex flex-wrap justify-center gap-3 text-[13px]">
            {view.members.map((m) => <span key={m.id} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(view.members, m.id) }} />{m.name}</span>)}
          </div>
          <div className="mb-1.5 flex justify-between text-[14px]"><span className="font-semibold">Table harmony</span><span className="tabular-nums text-sub">{view.menu.harmony}%</span></div>
          <Bar value={view.menu.harmony} color="#E9A23B" label="Table harmony" />
          <p className="mt-2 text-[13px] text-sub">For each person, their best match among the dishes to share, averaged across the table.</p>
        </section>
      )}
      <Dock><button type="button" className="btn btn-primary w-full" onClick={onMenu}>See our table menu</button></Dock>
    </div>
  );
}
