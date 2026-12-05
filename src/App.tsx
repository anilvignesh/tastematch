import { Toaster } from 'sonner';
import { codeIn } from '../shared/code.ts';
import { Home } from './Home.tsx';
import { Staff } from './Staff.tsx';
import { TablePage } from './table/TablePage.tsx';

export default function App() {
  const path = location.pathname;
  const code = codeIn(path);
  return (
    <>
      <Toaster position="bottom-center" offset={92} mobileOffset={{ bottom: 92 }} toastOptions={{ style: { borderRadius: 16, background: 'var(--solid)', color: 'var(--on-solid)', border: 'none', fontFamily: 'Arimo, system-ui, sans-serif', fontSize: 14 } }} />
      {path.startsWith('/staff') ? <Staff /> : code ? <TablePage code={code} /> : <Home />}
    </>
  );
}
