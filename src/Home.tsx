import BlurText from './ui/reactbits/BlurText.tsx';
import { useState } from 'react';
import { RESTAURANT } from '../shared/menu.ts';
import { GUEST, deleteData, logout, maskMobile, useAccount } from './lib/account.ts';
import { PassportCard } from './passport/PassportCard.tsx';
import { PassportFlow } from './passport/PassportFlow.tsx';
import { Bao, BaoSays } from './ui/Bao.tsx';
import { Dock, Screen } from './ui/bits.tsx';
import { DeleteSheet } from './ui/DeleteSheet.tsx';

export function Home() {
  const account = useAccount();
  const [building, setBuilding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  if (building || (account && !account.passport)) return <PassportFlow onDone={() => setBuilding(false)} onCancel={() => { setBuilding(false); if (account && !account.passport) logout(); }} />;

  if (!account) {
    return (
      <Screen>
        <div className="flex flex-1 flex-col justify-center gap-6">
          <Bao size={150} />
          <div>
            <div className="eyebrow">TasteMatch</div>
            <h1 className="mt-2 font-display text-[38px] leading-[1.0]"><BlurText text="Know what you'll love before you order." animateBy="words" trigger="load" stepDuration={0.3} /></h1>
            <p className="mt-4 text-[18px] font-semibold text-sub">Scan. Match. Eat.</p>
          </div>
        </div>
        <Dock>
          <button type="button" className="btn btn-primary w-full" onClick={() => setBuilding(true)}>Build my passport</button>
          <a href="/t/demo" className="mt-1 flex min-h-11 items-center justify-center text-[15px] font-semibold text-forest underline underline-offset-4">I'm at {RESTAURANT.name}, open a table</a>
        </Dock>
      </Screen>
    );
  }
  return (
    <Screen>
      <div className="mb-4 flex items-center justify-between text-[14px] text-sub">
        <span>Logged in · {maskMobile(account.mobile)}</span>
        <button type="button" className="min-h-11 font-semibold" onClick={logout}>Log out</button>
      </div>
      <div className="flex flex-col gap-5">
        <BaoSays mood="happy">Your passport is ready. Scan a table QR and I'll sort the menu.</BaoSays>
        <PassportCard p={account.passport!} guest={account.mobile === GUEST} />
        <div className="flex justify-between text-[14px]">
          <button type="button" className="min-h-11 font-semibold text-forest" onClick={() => setBuilding(true)}>Rebuild passport</button>
          <button type="button" className="min-h-11 font-semibold text-chilli" onClick={() => setDeleting(true)}>Delete my data</button>
        </div>
      </div>
      <DeleteSheet open={deleting} onClose={() => setDeleting(false)} onDelete={() => { setDeleting(false); deleteData(); }} />
      <Dock><a href="/t/demo" className="btn btn-primary w-full">Open a table at {RESTAURANT.name}</a></Dock>
    </Screen>
  );
}
