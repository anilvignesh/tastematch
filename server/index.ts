import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, type WebSocket } from 'ws';
import { Table } from './table.ts';
import { Rooms } from './rooms.ts';
import { codeIn, newCode } from '../shared/code.ts';
import { MENU } from '../shared/menu.ts';
import { canEat } from '../shared/match.ts';
import type { ClientMsg, ServerMsg, StaffView } from '../shared/protocol.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const PORT = Number(process.env.PORT ?? 8787);
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ico': 'image/x-icon',
};
const SECURITY: Record<string, string> = { 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'no-referrer' };

const server = http.createServer((req, res) => {
  try { serve(req, res); } catch (e) { console.error('request failed', e); if (!res.headersSent) res.writeHead(400, SECURITY); res.end(); }
});

// Phones report their crashes here; they land in the server log as [client-error]. No personal data is sent.
const errorBudget = new Map<string, { n: number; at: number }>();
function clientError(req: http.IncomingMessage, res: http.ServerResponse) {
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').split(',')[0];
  const now = Date.now(), b = errorBudget.get(ip);
  const ok = !b || now - b.at > 60_000 ? (errorBudget.set(ip, { n: 1, at: now }), true) : ++b.n <= 20;
  let body = '';
  req.on('data', (c: Buffer) => { if (body.length < 4000) body += c.toString(); });
  req.on('end', () => {
    if (ok) {
      try {
        const e = JSON.parse(body) as { message?: string; stack?: string; page?: string; ua?: string };
        console.error('[client-error]', JSON.stringify({ message: String(e.message ?? '').slice(0, 300), page: String(e.page ?? '').slice(0, 100), ua: String(e.ua ?? '').slice(0, 160), stack: String(e.stack ?? '').slice(0, 1500) }));
      } catch { /* not JSON: ignore */ }
    }
    res.writeHead(204); res.end();
  });
}

function serve(req: http.IncomingMessage, res: http.ServerResponse) {
  for (const [k, v] of Object.entries(SECURITY)) res.setHeader(k, v);
  const url = new URL(req.url ?? '/', 'http://x');
  if (url.pathname === '/health') { res.end('ok'); return; }
  if (url.pathname === '/api/error' && req.method === 'POST') { clientError(req, res); return; }
  // /t or /t/anything-not-a-code opens a fresh table. A real code stays.
  const p = url.pathname.replace(/\/$/, '');
  if (p === '/t' || p.startsWith('/t/')) {
    const code = codeIn(url.pathname);
    if (!code) { res.writeHead(302, { location: `/t/${newCode((c) => rooms.has(c))}`, 'cache-control': 'no-store' }).end(); return; }
    if (`/t/${code}` !== url.pathname) { res.writeHead(302, { location: `/t/${code}` }).end(); return; }
  }
  let file = path.join(root, decodeURIComponent(url.pathname)); // malformed escapes throw → 400 above
  if (file !== root && !file.startsWith(root + path.sep)) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
  const headers: Record<string, string> = { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' };
  if (url.pathname.startsWith('/assets/')) headers['cache-control'] = 'public, max-age=86400';
  res.writeHead(200, { ...headers, 'content-length': fs.statSync(file).size });
  fs.createReadStream(file).pipe(res);
}

interface Conn { ws: WebSocket; code: string | null; memberId: string | null; staff: boolean; sent: number }
const conns = new Set<Conn>();
const send = (c: Conn, msg: ServerMsg) => { if (c.ws.readyState === c.ws.OPEN) c.ws.send(JSON.stringify(msg)); };

let orderNo = 100;
const rooms = new Rooms<Table>({ max: 200, idleMs: 45 * 60_000, make: (code) => { const t = new Table(Date.now, () => ++orderNo); t.code = code; return t; }, drop: () => {} });
setInterval(() => rooms.sweep(Date.now()), 60_000);

function staffView(): StaffView {
  const v: StaffView = { tables: [], personas: {}, dishCounts: {}, hiddenCounts: {}, ratings: {}, diners: 0 };
  for (const t of rooms.all()) {
    const people = t.people();
    if (!people.length) continue;
    const view = t.view(null);
    v.tables.push({ code: t.code, people: people.map((p) => ({ name: p.name, diet: p.diet, allergies: p.allergies, heatMax: p.heatMax, persona: p.persona })), orders: t.allOrders(), harmony: view.menu.harmony, events: view.events });
    v.diners += people.length;
    for (const p of people) {
      v.personas[p.persona] = (v.personas[p.persona] ?? 0) + 1;
      for (const d of MENU) if (!canEat(p, d)) v.hiddenCounts[d.id] = (v.hiddenCounts[d.id] ?? 0) + 1;
    }
    for (const o of t.allOrders()) for (const l of o.lines) v.dishCounts[l.dishId] = (v.dishCounts[l.dishId] ?? 0) + l.qty;
    for (const [dishId, byWho] of Object.entries(t.allRatings())) {
      const r = (v.ratings[Number(dishId)] ??= { yes: 0, meh: 0, no: 0 });
      for (const val of Object.values(byWho)) r[val === 1 ? 'yes' : val === 0 ? 'meh' : 'no']++;
    }
  }
  return v;
}

/** Push fresh views to everyone whose table changed, and to staff screens. */
function flush(code: string) {
  const t = rooms.get(code);
  if (!t) return;
  for (const c of conns) {
    if (c.code === code && c.sent !== t.version) { c.sent = t.version; send(c, { t: 'state', view: t.view(c.memberId) }); }
  }
  const sv = staffView();
  for (const c of conns) if (c.staff) send(c, { t: 'staff', view: sv });
}

const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 8192 });
wss.on('connection', (ws, req) => {
  ws.on('error', (e) => { console.error('socket error', e.message); ws.terminate(); });
  const raw = new URL(req.url ?? '/', 'http://x').searchParams.get('t')?.toUpperCase() ?? '';
  const code = codeIn(`/t/${raw}`);
  const c: Conn = { ws, code: null, memberId: null, staff: false, sent: -1 };
  if (code) {
    if (!rooms.open(code, Date.now())) { send(c, { t: 'busy' }); ws.close(); return; }
    c.code = code;
    rooms.connect(code, 1);
  }
  conns.add(c);
  ws.on('message', (data) => {
    let m: ClientMsg;
    try { m = JSON.parse(String(data)); } catch { return; }
    if (!m || typeof m !== 'object' || typeof m.t !== 'string') return;
    try { handle(m); } catch (e) { console.error('message failed', m.t, e); }
  });
  const handle = (m: ClientMsg) => {
    if (m.t === 'staff') { c.staff = true; send(c, { t: 'staff', view: staffView() }); return; }
    if (m.t === 'seen') {
      if (!c.staff || typeof m.code !== 'string') return;
      const t = rooms.get(m.code); if (!t) return;
      t.seen(Number(m.number)); flush(m.code); return;
    }
    if (m.t === 'served') {
      if (!c.staff || typeof m.code !== 'string') return;
      const t = rooms.get(m.code); if (!t) return;
      t.served(Number(m.number)); flush(m.code); return;
    }
    if (m.t === 'hb') { send(c, { t: 'hb' }); return; }
    if (!c.code) return;
    const t = rooms.get(c.code);
    if (!t) return;
    rooms.touch(c.code, Date.now());
    const me = c.memberId;
    switch (m.t) {
      case 'hello':
        if (typeof m.memberId === 'string' && t.has(m.memberId)) { c.memberId = m.memberId; t.online(m.memberId, true); send(c, { t: 'joined', memberId: m.memberId }); }
        else if (m.memberId) send(c, { t: 'unknown' });
        c.sent = -1;
        break;
      case 'join': { const id = t.join(m.passport); if (id) { c.memberId = id; send(c, { t: 'joined', memberId: id }); } break; }
      case 'friend': if (me) t.join(m.passport, me); break;
      case 'remove': if (me && typeof m.memberId === 'string' && t.remove(me, m.memberId) && m.memberId === me) c.memberId = null; break;
      case 'cart': if (me) t.setCart(me, Number(m.dishId), Number(m.qty)); break;
      case 'send': if (me) t.send(me); break;
      case 'rate': if (me) t.rate(me, Number(m.dishId), Number(m.value) as 1 | 0 | -1); break;
    }
    flush(c.code);
    if (c.sent !== t.version) { c.sent = t.version; send(c, { t: 'state', view: t.view(c.memberId) }); }
  };
  ws.on('close', () => {
    conns.delete(c);
    if (!c.code) return;
    rooms.connect(c.code, -1);
    rooms.touch(c.code, Date.now());
    const id = c.memberId;
    if (id && ![...conns].some((x) => x.code === c.code && x.memberId === id)) { rooms.get(c.code)?.online(id, false); flush(c.code); }
  });
});

server.listen(PORT, () => console.log(`TasteMatch on :${PORT}`));
