import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useSession } from './session.jsx';

export function Login() {
  const { status, user, signIn } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tenantId, setTenantId] = useState('');
  const [choices, setChoices] = useState([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'ready' && user) {
    return <Navigate to={user.isSuperAdmin ? '/admin' : '/app'} replace />;
  }

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const next = await signIn(email, password, tenantId || undefined);
      navigate(next.isSuperAdmin ? '/admin' : '/app', { replace: true });
    } catch (err) {
      if (err.code === 'tenant_required') setChoices(err.memberships || []);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="gate">
      <section className="gate-side">
        <b>HISYNC</b>
        <p>The front desk for a real estate workspace. Sign in with the email your company was given.</p>
      </section>
      <form onSubmit={submit}>
        <h1 className="d" style={{ fontSize: 36 }}>Sign in</h1>
        <p className="p" style={{ margin: '8px 0 18px' }}>Super admins land in the LTAB panel. Everyone else lands in their workspace.</p>
        {error ? <p className="err">{error}</p> : null}
        <label className="field"><span>Email</span><input className="ni" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
        <label className="field"><span>Password</span><input className="ni" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
        {choices.length > 0 ? (
          <label className="field"><span>Workspace</span>
            <select className="ni" value={tenantId} onChange={(event) => setTenantId(event.target.value)} required>
              <option value="">Choose</option>
              {choices.map((choice) => <option key={choice.tenantId} value={choice.tenantId}>{choice.tenantName}</option>)}
            </select>
          </label>
        ) : null}
        <button className="btn pri" style={{ marginTop: 18 }} disabled={busy || status === 'loading'}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  );
}
