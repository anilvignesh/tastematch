import { codeIn } from '../shared/code.ts';
import { Home } from './Home.tsx';
import { Staff } from './Staff.tsx';
import { TablePage } from './table/TablePage.tsx';

export default function App() {
  const path = location.pathname;
  if (path.startsWith('/staff')) return <Staff />;
  const code = codeIn(path);
  if (code) return <TablePage code={code} />;
  return <Home />;
}
