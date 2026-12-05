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
      <Toaster position="top-center" offset={12} toastOptions={{ style: { borderRadius: 18, background: '#2A211B', color: '#FFF6EA', border: '2px solid #3A2E25', fontFamily: 'Inter, system-ui, sans-serif', fontSize: 14 } }} />
      {path.startsWith('/staff') ? <Staff /> : code ? <TablePage code={code} /> : <Home />}
    </>
  );
}
