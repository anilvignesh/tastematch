/** Sends every uncaught error on this phone to the server log, once per message. */
export function reportErrors() {
  const sent = new Set<string>();
  const send = (message: string, stack?: string) => {
    if (sent.has(message) || sent.size > 20) return;
    sent.add(message);
    const body = JSON.stringify({ message, stack, page: location.pathname, ua: navigator.userAgent });
    if (!navigator.sendBeacon?.('/api/error', new Blob([body], { type: 'application/json' }))) {
      fetch('/api/error', { method: 'POST', body, keepalive: true }).catch(() => {});
    }
  };
  addEventListener('error', (e) => send(e.message, (e.error as Error | undefined)?.stack));
  addEventListener('unhandledrejection', (e) => { const r = e.reason as Error | undefined; send(r?.message ?? String(e.reason), r?.stack); });
}
