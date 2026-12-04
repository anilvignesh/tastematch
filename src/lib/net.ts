import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClientMsg, ServerMsg, StaffView, TableView } from '../../shared/protocol.ts';

const wsUrl = (q: string) => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws${q}`;

/** One table's live connection. Remembers your member id per table, so a refresh rejoins you. */
export function useTable(code: string) {
  const key = `tastematch-member-${code}`;
  const [view, setView] = useState<TableView | null>(null);
  const [status, setStatus] = useState<'connecting' | 'live' | 'offline' | 'busy'>('connecting');
  const ws = useRef<WebSocket | null>(null);

  useEffect(() => {
    let stop = false, retry = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const open = () => {
      const s = new WebSocket(wsUrl(`?t=${code}`));
      ws.current = s;
      s.onopen = () => { retry = 0; setStatus('live'); s.send(JSON.stringify({ t: 'hello', memberId: localStorage.getItem(key) ?? undefined } satisfies ClientMsg)); };
      s.onmessage = (e) => {
        const m = JSON.parse(e.data) as ServerMsg;
        if (m.t === 'state') setView(m.view);
        else if (m.t === 'joined') localStorage.setItem(key, m.memberId);
        else if (m.t === 'unknown') localStorage.removeItem(key);
        else if (m.t === 'busy') { stop = true; setStatus('busy'); }
      };
      s.onclose = () => {
        if (stop) return;
        setStatus('offline');
        timer = setTimeout(open, Math.min(8000, 500 * 2 ** retry++));
      };
    };
    open();
    const hb = setInterval(() => { if (ws.current?.readyState === 1) ws.current.send('{"t":"hb"}'); }, 25000);
    return () => { stop = true; clearTimeout(timer); clearInterval(hb); ws.current?.close(); };
  }, [code, key]);

  const send = useCallback((m: ClientMsg) => {
    if (m.t === 'remove' && view?.me && m.memberId === view.me) localStorage.removeItem(key);
    if (ws.current?.readyState === 1) ws.current.send(JSON.stringify(m));
  }, [key, view?.me]);
  return { view, status, send };
}

/** The restaurant screen: every table, live. */
export function useStaff() {
  const [view, setView] = useState<StaffView | null>(null);
  const ws = useRef<WebSocket | null>(null);
  useEffect(() => {
    let stop = false, timer: ReturnType<typeof setTimeout> | undefined;
    const open = () => {
      const s = new WebSocket(wsUrl(''));
      ws.current = s;
      s.onopen = () => s.send('{"t":"staff"}');
      s.onmessage = (e) => { const m = JSON.parse(e.data) as ServerMsg; if (m.t === 'staff') setView(m.view); };
      s.onclose = () => { if (!stop) timer = setTimeout(open, 1500); };
    };
    open();
    return () => { stop = true; clearTimeout(timer); ws.current?.close(); };
  }, []);
  const send = useCallback((m: ClientMsg) => { if (ws.current?.readyState === 1) ws.current.send(JSON.stringify(m)); }, []);
  return { view, send };
}
