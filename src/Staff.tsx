import { motion } from 'motion/react';
import { MENU, RESTAURANT, dish } from '../shared/menu.ts';
import { useStaff } from './lib/net.ts';
import { Bao } from './ui/Bao.tsx';
import { Bar, rupees } from './ui/bits.tsx';

/** The restaurant's screen: live tables with a server brief, orders, and anonymous taste insight. */
export function Staff() {
  const { view, send } = useStaff();
  const personas = Object.entries(view?.personas ?? {}).sort((a, b) => b[1] - a[1]);
  const top = Object.entries(view?.dishCounts ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const gaps = Object.entries(view?.hiddenCounts ?? {}).filter(([, n]) => view && n / Math.max(1, view.diners) >= 0.5).map(([id]) => dish(Number(id)));
  const gapCourses = [...new Set(gaps.map((g) => g.course))];
  const ratings = Object.entries(view?.ratings ?? {}).map(([id, r]) => ({ d: dish(Number(id)), ...r, total: r.yes + r.meh + r.no })).sort((a, b) => b.total - a.total);
  const tables = view?.tables ?? [];
  const peakPersona = personas[0]?.[1] ?? 1;

  return (
    <div className="mx-auto min-h-dvh max-w-6xl px-5 py-6">
      <header className="mb-6 flex items-center gap-4">
        <Bao size={56} />
        <div>
          <div className="eyebrow">Restaurant view · live</div>
          <h1 className="font-display text-[32px] leading-tight">{RESTAURANT.name}</h1>
        </div>
        <div className="ml-auto text-right"><div className="font-display text-[32px] tabular-nums">{view?.diners ?? 0}</div><div className="text-[13px] text-sub">diners with a passport</div></div>
      </header>
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="t-h">
          <h2 id="t-h" className="mb-3 font-display text-[24px]">Tables</h2>
          {tables.length === 0 && <p className="rounded-2xl border border-dashed border-line p-6 text-sub">No tables yet. Open <b>/t/demo</b> on a phone to start one.</p>}
          <div className="space-y-3">
            {tables.map((t) => (
              <motion.article layout key={t.code} className="rounded-[24px] border border-line bg-card p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-[22px]">Table {t.code}</h3>
                  <span className="text-[13px] text-sub">Harmony {t.harmony}%</span>
                </div>
                <div className="mt-3">
                  <div className="text-[12px] font-semibold uppercase tracking-wider text-sub">Server brief</div>
                  <ul className="mt-1 grid gap-1 sm:grid-cols-2">
                    {t.people.map((p, i) => (
                      <li key={i} className="text-[14px]"><b>{p.name}</b> · {p.diet} · {['no heat', 'mild', 'medium', 'hot'][p.heatMax]}{p.allergies.length > 0 && <span className="ml-1 rounded bg-chilli-soft px-1.5 font-semibold text-chilli">No {p.allergies.join(', ')}</span>}</li>
                    ))}
                  </ul>
                </div>
                {t.orders.map((o) => (
                  <div key={o.number} className="mt-3 rounded-2xl bg-paper p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">Order #{o.number} · {rupees(o.total)}</span>
                      {o.seen ? <span className="text-[13px] font-semibold text-forest">Seen</span> : <button type="button" onClick={() => send({ t: 'seen', code: t.code, number: o.number })} className="btn btn-primary min-h-10 px-4 text-[14px]">Mark seen</button>}
                    </div>
                    <ul className="mt-1 text-[14px] text-sub">{o.lines.map((l) => <li key={l.dishId}>{l.qty} × {dish(l.dishId).name}</li>)}</ul>
                  </div>
                ))}
              </motion.article>
            ))}
          </div>
        </section>
        <aside className="space-y-4">
          <section className="rounded-[24px] border border-line bg-card p-4">
            <h2 className="font-display text-[20px]">Who's eating today</h2>
            {personas.length === 0 ? <p className="text-[14px] text-sub">Taste personas appear as diners join.</p> : (
              <ul className="mt-2 space-y-2">{personas.map(([p, n]) => <li key={p}><div className="mb-1 flex justify-between text-[14px]"><span>{p}</span><span className="tabular-nums text-sub">{n}</span></div><Bar value={(n / peakPersona) * 100} color="#C8432B" label={p} /></li>)}</ul>
            )}
          </section>
          <section className="rounded-[24px] border border-line bg-card p-4">
            <h2 className="font-display text-[20px]">Most ordered</h2>
            {top.length === 0 ? <p className="text-[14px] text-sub">No orders yet.</p> : <ol className="mt-2 space-y-1 text-[14px]">{top.map(([id, n], i) => <li key={id} className="flex gap-2"><span className="font-display text-chilli">{i + 1}</span><span className="flex-1">{dish(Number(id)).name}</span><span className="tabular-nums text-sub">{n}</span></li>)}</ol>}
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
            {ratings.length === 0 ? <p className="text-[14px] text-sub">Ratings appear after diners eat.</p> : <ul className="mt-2 space-y-1 text-[14px]">{ratings.slice(0, 6).map((r) => <li key={r.d.id} className="flex justify-between"><span>{r.d.name}</span><span className="tabular-nums"><span className="text-forest">{r.yes} yes</span> · {r.meh} kind of · <span className="text-chilli">{r.no} no</span></span></li>)}</ul>}
          </section>
          <p className="text-[12px] text-sub">Anonymous: the restaurant sees first names, diets and allergies for service, never mobile numbers or order histories. All data here is sample data.</p>
        </aside>
      </div>
    </div>
  );
}
