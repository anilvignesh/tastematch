import NumberFlow from '@number-flow/react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { MENU, RESTAURANT, dish } from '../shared/menu.ts';
import { useStaff } from './lib/net.ts';
import { Bao } from './ui/Bao.tsx';
import { Emoji, personaEmoji } from './ui/Emoji.tsx';
import { PALETTE } from './ui/Radar.tsx';
import { rupees } from './ui/bits.tsx';
import { Cooking } from './ui/Cooking.tsx';

const ago = (at: number) => { const s = Math.max(0, Math.round((Date.now() - at) / 1000)); return s < 60 ? `${s}s ago` : `${Math.round(s / 60)}m ago`; };

/** The restaurant's screen: live counters, a feed, tables with a server brief, and anonymous taste insight. */
export function Staff() {
  const { view, send } = useStaff();
  const [, tick] = useState(0);
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 10_000); return () => clearInterval(id); }, []);
  const tables = view?.tables ?? [];
  const orders = tables.flatMap((t) => t.orders);
  const revenue = orders.reduce((s, o) => s + o.total, 0);
  const personas = Object.entries(view?.personas ?? {}).sort((a, b) => b[1] - a[1]);
  const personaTotal = personas.reduce((s, [, n]) => s + n, 0);
  const top = Object.entries(view?.dishCounts ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topMax = top[0]?.[1] ?? 1;
  const gaps = Object.entries(view?.hiddenCounts ?? {}).filter(([, n]) => view && n / Math.max(1, view.diners) >= 0.5).map(([id]) => dish(Number(id)));
  const gapCourses = [...new Set(gaps.map((g) => g.course))];
  const ratings = Object.entries(view?.ratings ?? {}).map(([id, r]) => ({ d: dish(Number(id)), ...r, total: r.yes + r.meh + r.no })).sort((a, b) => b.total - a.total);
  const feed = tables.flatMap((t) => t.events.map((e) => ({ ...e, code: t.code }))).sort((a, b) => b.at - a.at).slice(0, 8);
  const sorted = [...tables].sort((a, b) => Number(b.orders.some((o) => !o.seen)) - Number(a.orders.some((o) => !o.seen)));

  let angle = 0;
  const arcs = personas.map(([p, n], i) => {
    const a0 = angle, a1 = angle + (n / Math.max(1, personaTotal)) * Math.PI * 2;
    angle = a1;
    const r = 52, c = 64, large = a1 - a0 > Math.PI ? 1 : 0;
    const pt = (a: number) => `${c + r * Math.sin(a)},${c - r * Math.cos(a)}`;
    const d = personas.length === 1 ? `M${c},${c - r} A${r},${r} 0 1 1 ${c - 0.01},${c - r}` : `M${pt(a0)} A${r},${r} 0 ${large} 1 ${pt(a1)}`;
    return { p, n, d, color: PALETTE[i % PALETTE.length] };
  });

  return (
    <div className="mx-auto min-h-dvh max-w-7xl px-5 py-6">
      <header className="mb-5 flex flex-wrap items-center gap-4">
        <Bao size={56} mood={orders.some((o) => !o.seen) ? 'hungry' : 'happy'} />
        <div>
          <div className="eyebrow flex items-center gap-2"><span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-chilli opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-chilli" /></span>Restaurant view · live</div>
          <h1 className="font-display text-[32px] leading-tight">{RESTAURANT.name}</h1>
        </div>
      </header>

      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {([['Diners with a passport', view?.diners ?? 0, ''], ['Tables open', tables.length, ''], ['Orders', orders.length, ''], ['Revenue', revenue, '₹']] as const).map(([k, v, pre]) => (
          <div key={k} className="rounded-[22px] border border-line bg-card p-4">
            <div className="font-display text-[34px] leading-none tabular-nums"><NumberFlow value={v} prefix={pre} locales="en-IN" /></div>
            <div className="mt-1 text-[13px] text-sub">{k}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="t-h">
          <h2 id="t-h" className="mb-3 font-display text-[24px]">Tables</h2>
          {tables.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-sub">No tables yet. Open <b>/t/demo</b> on a phone to start one.</p>}
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {sorted.map((t) => {
                const allergic = t.people.filter((p) => p.allergies.length);
                const fresh = t.orders.filter((o) => !o.seen);
                return (
                  <motion.article layout key={t.code} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={`rounded-[24px] border bg-card p-4 ${fresh.length ? 'border-chilli shadow-[0_0_0_4px_rgba(200,67,43,.12)]' : 'border-line'}`}>
                    <div className="flex items-center justify-between gap-3">
                      <h3 className="font-display text-[22px]">Table {t.code}</h3>
                      <div className="flex items-center gap-2">
                        {fresh.length > 0 && <span className="animate-pulse rounded-full bg-chilli px-2.5 py-1 text-[12px] font-bold uppercase tracking-wider text-card">New order</span>}
                        <span className="text-[13px] text-sub">Harmony {t.harmony}%</span>
                      </div>
                    </div>
                    {allergic.length > 0 && (
                      <div className="mt-3 rounded-2xl bg-chilli-soft px-3 py-2 text-[14px] font-semibold text-chilli" role="note">
                        Allergy alert: {allergic.map((p) => `${p.name} (no ${p.allergies.join(', ')})`).join(' · ')}
                      </div>
                    )}
                    <ul className="mt-3 flex flex-wrap gap-2">
                      {t.people.map((p, i) => (
                        <li key={i} className="inline-flex items-center gap-1.5 rounded-full bg-paper py-1 pl-1.5 pr-3 text-[14px]">
                          <Emoji name={personaEmoji(p.persona)} size={20} /><b>{p.name}</b><span className="text-sub">· {p.diet} · {['no heat', 'mild', 'medium', 'hot'][p.heatMax]}</span>
                        </li>
                      ))}
                    </ul>
                    {t.orders.map((o) => (
                      <div key={o.number} className="mt-3 rounded-2xl bg-paper p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">Order #{o.number} · {rupees(o.total)} <span className="font-normal text-sub">· {ago(o.sentAt)}</span></span>
                          {o.served ? <span className="text-[13px] font-semibold text-saffron">Served</span>
                            : o.seen ? <span className="flex items-center gap-2"><span className="flex items-center gap-1 text-[13px] font-semibold text-forest"><Cooking size={32} />Cooking</span><button type="button" onClick={() => send({ t: 'served', code: t.code, number: o.number })} className="btn min-h-10 rounded-[14px] border-2 border-forest px-3 text-[14px] font-semibold text-forest">Mark served</button></span>
                            : <button type="button" onClick={() => send({ t: 'seen', code: t.code, number: o.number })} className="btn btn-primary min-h-10 px-4 text-[14px]">Mark seen</button>}
                        </div>
                        <ul className="mt-1 columns-2 text-[14px] text-sub">{o.lines.map((l) => <li key={l.dishId}>{l.qty} × {dish(l.dishId).name}</li>)}</ul>
                      </div>
                    ))}
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-[24px] border border-line bg-card p-4">
            <h2 className="font-display text-[20px]">Live feed</h2>
            {feed.length === 0 ? <p className="text-[14px] text-sub">Joins, picks and orders appear here as they happen.</p> : (
              <ul className="mt-2 space-y-1.5">
                <AnimatePresence initial={false}>
                  {feed.map((e) => (
                    <motion.li key={`${e.code}-${e.id}`} layout initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} className="flex items-baseline gap-2 text-[14px]">
                      <span className="rounded bg-paper px-1.5 text-[11px] font-bold">{e.code}</span>
                      <span className="flex-1">{e.text}</span>
                      <span className="text-[12px] text-sub">{ago(e.at)}</span>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </section>
          <section className="rounded-[24px] border border-line bg-card p-4">
            <h2 className="font-display text-[20px]">Who's eating today</h2>
            {personas.length === 0 ? <p className="text-[14px] text-sub">Taste personas appear as diners join.</p> : (
              <div className="mt-2 flex items-center gap-4">
                <svg width="128" height="128" viewBox="0 0 128 128" role="img" aria-label={personas.map(([p, n]) => `${p} ${n}`).join(', ')}>
                  {arcs.map((a) => <motion.path key={a.p} d={a.d} fill="none" stroke={a.color} strokeWidth="18" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.8 }} />)}
                  <text x="64" y="70" textAnchor="middle" fontSize="22" fontFamily="Bricolage Grotesque, sans-serif" fontWeight="800" fill="#FFF6EA">{personaTotal}</text>
                </svg>
                <ul className="flex-1 space-y-1.5 text-[14px]">{arcs.map((a) => <li key={a.p} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: a.color }} /><Emoji name={personaEmoji(a.p)} size={18} /><span className="flex-1">{a.p}</span><span className="tabular-nums text-sub">{a.n}</span></li>)}</ul>
              </div>
            )}
          </section>
          <section className="rounded-[24px] border border-line bg-card p-4">
            <h2 className="font-display text-[20px]">Most ordered</h2>
            {top.length === 0 ? <p className="text-[14px] text-sub">No orders yet.</p> : (
              <ol className="mt-2 space-y-2 text-[14px]">{top.map(([id, n]) => (
                <li key={id}><div className="flex justify-between"><span>{dish(Number(id)).name}</span><span className="tabular-nums text-sub">{n}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-line"><motion.div className="h-full rounded-full bg-saffron" initial={{ width: 0 }} animate={{ width: `${(n / topMax) * 100}%` }} /></div></li>
              ))}</ol>
            )}
          </section>
          <section className="rounded-[24px] border border-line bg-card p-4">
            <h2 className="font-display text-[20px]">Menu gaps</h2>
            {gaps.length === 0 ? <p className="text-[14px] text-sub">No dish is hidden for most of today's diners.</p> : (
              <>
                <p className="mt-1 text-[14px]">{gaps.length} of {MENU.length} dishes are hidden for half or more of today's diners, mostly in <b>{gapCourses.slice(0, 3).join(', ')}</b>.</p>
                <p className="mt-1 text-[13px] text-sub">One more dish there that suits these diets and allergies would reach more people.</p>
              </>
            )}
          </section>
          <section className="rounded-[24px] border border-line bg-card p-4">
            <h2 className="font-display text-[20px]">Did it match?</h2>
            {ratings.length === 0 ? <p className="text-[14px] text-sub">Ratings appear after diners eat.</p> : (
              <ul className="mt-2 space-y-2 text-[14px]">{ratings.slice(0, 6).map((r) => (
                <li key={r.d.id}>
                  <div className="flex justify-between"><span>{r.d.name}</span><span className="tabular-nums text-sub">{Math.round((r.yes / r.total) * 100)}% yes</span></div>
                  <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-line" aria-label={`${r.yes} yes, ${r.meh} kind of, ${r.no} no`}>
                    <div className="bg-forest" style={{ width: `${(r.yes / r.total) * 100}%` }} /><div className="bg-saffron" style={{ width: `${(r.meh / r.total) * 100}%` }} /><div className="bg-chilli" style={{ width: `${(r.no / r.total) * 100}%` }} />
                  </div>
                </li>
              ))}</ul>
            )}
          </section>
          <p className="text-[12px] text-sub">Anonymous: the restaurant sees first names, diets and allergies for service, never mobile numbers or order histories. All data here is sample data.</p>
        </aside>
      </div>
    </div>
  );
}
