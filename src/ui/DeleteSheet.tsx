import { useState } from 'react';
import { Drawer } from 'vaul';

const RED = '#d93a2b';

/** Confirms a permanent delete: a plain warning, then the word DELETE typed out. */
export function DeleteSheet({ open, onClose, onDelete }: { open: boolean; onClose: () => void; onDelete: () => void }) {
  const [typed, setTyped] = useState('');
  const ok = typed.trim() === 'DELETE';
  const close = () => { setTyped(''); onClose(); };
  return (
    <Drawer.Root open={open} onOpenChange={(o) => !o && close()}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-40 bg-black/50" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto w-full max-w-[460px] rounded-t-[28px] bg-paper px-5 pb-[max(20px,env(safe-area-inset-bottom))] pt-3 outline-none">
          <Drawer.Handle />
          <Drawer.Title className="mt-5 text-[26px] font-bold leading-[30px] tracking-[-0.8px]">Delete your passport?</Drawer.Title>
          <Drawer.Description asChild>
            <div className="mt-3 rounded-2xl p-4 text-[14px] leading-[20px]" style={{ background: `${RED}14`, color: RED }}>
              <p className="font-bold">This cannot be undone.</p>
              <p className="mt-1">Your taste profile, food rules, points and login on this phone are removed. To use TasteMatch again you build a new passport from scratch.</p>
            </div>
          </Drawer.Description>
          <label className="mt-5 block">
            <span className="mb-2 block text-[14px] font-bold">Type DELETE to confirm</span>
            <input value={typed} onChange={(e) => setTyped(e.target.value)} autoCapitalize="characters" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="done"
              onKeyDown={(e) => { if (e.key === 'Enter' && ok) onDelete(); }}
              aria-label="Type DELETE to confirm" placeholder="DELETE"
              className="h-14 w-full rounded-2xl border-2 border-transparent bg-card px-4 text-[18px] font-bold tracking-wider outline-none focus:border-forest" />
          </label>
          <button type="button" disabled={!ok} onClick={onDelete} className="btn mt-5 w-full text-white disabled:cursor-not-allowed disabled:bg-line disabled:text-sub" style={ok ? { background: RED } : undefined}>Delete forever</button>
          <button type="button" onClick={close} className="btn btn-ghost mt-2 w-full">Keep my data</button>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
