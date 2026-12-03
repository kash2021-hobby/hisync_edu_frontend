import { Navigate, Route, Routes } from 'react-router-dom';
import { can } from './shared/index.js';
import { AdminApp } from './AdminApp.jsx';
import { Login } from './Login.jsx';
import { PublicBooking, PublicPortfolio, PublicProperty } from './publicSite.jsx';
import { useSession } from './session.jsx';
import { TenantApp } from './TenantApp.jsx';

function Gate({ children, allow }) {
  const { status, user } = useSession();
  if (status === 'loading') return <main className="gate" style={{ gridTemplateColumns: '1fr' }}><p className="p" style={{ margin: 'auto' }}>Checking your session…</p></main>;
  if (!user) return <Navigate to="/login" replace />;
  if (!allow(user)) return <Navigate to={user.isSuperAdmin ? '/admin' : '/app'} replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/s/:slug/visit" element={<PublicBooking />} />
      <Route path="/s/:slug/:propertySlug" element={<PublicProperty />} />
      <Route path="/s/:slug" element={<PublicPortfolio />} />
      <Route path="/app/*" element={<Gate allow={(user) => !user.isSuperAdmin && can(user.memberships?.[0]?.role, 'workspace.view')}><TenantApp /></Gate>} />
      <Route path="/admin/*" element={<Gate allow={(user) => user.isSuperAdmin && can('super_admin', 'platform.admin')}><AdminApp /></Gate>} />
      <Route path="*" element={<Home />} />
    </Routes>
  );
}

function Home() {
  const { status, user } = useSession();
  if (status === 'loading') return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.isSuperAdmin ? '/admin' : '/app'} replace />;
}
