import { WebHaptics } from 'web-haptics';

/** Small buzz on key actions. Silent where the device has no vibration (desktop, most iPhones). */
let h: WebHaptics | null = null;
export function buzz(kind: 'tap' | 'success' = 'tap') {
  try {
    h ??= new WebHaptics();
    void h.trigger(kind === 'tap' ? 12 : 'success');
  } catch { /* no haptics here */ }
}
