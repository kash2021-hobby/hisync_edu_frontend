import { useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { api } from './api.js';
import { AdminSheets } from './sheets.jsx';
import { useSession } from './session.jsx';
import { Av, Dialog, Glyph, Tog, Toast } from './ui.jsx';

const NAV = [
  ['/admin', 'Overview', 'home', true],
  ['/admin/requests', 'Service requests', 'inbox'],
  ['/admin/tickets', 'Set-up tickets', 'link'],
  ['/admin/agents', 'Agents', 'users'],
  ['/admin/fees', 'Service fee', 'wallet'],
  ['/admin/packages', 'Ad packages', 'rocket'],
  ['/admin/services', 'Services & samples', 'play'],
  ['/admin/plans', 'Plans', 'grid'],
  ['/admin/credits', 'Credit costs', 'bolt'],
  ['/admin/themes', 'Site themes', 'palette'],
  ['/admin/sheets', 'Google Sheets', 'link'],
];

export function AdminApp() {
  const { user, signOut } = useSession();
  const [market, setMarket] = useState(localStorage.getItem('hycin.market') || 'IN');
  const [settings, setSettings] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');
  const [creating, setCreating] = useState(false);

  async function load() {
    const [settingRows, tenantRows] = await Promise.all([
      api('/api/admin/settings'),
      api('/api/admin/tenants'),
    ]);
    setSettings(settingRows.settings);
    setTenants(tenantRows.tenants);
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function save(key, value) {
    const result = await api('/api/admin/settings/' + key, { method: 'PUT', body: { value } });
    setSettings({ ...settings, [key]: result.value });
    setToast('Saved.');
  }

  function chooseMarket(next) {
    localStorage.setItem('hycin.market', next);
    setMarket(next);
  }

  return (
    <div className="dsk">
      <nav className="dnav">
        <div className="brand"><b>LTAB</b><span className="tag" style={{ background: 'var(--orange)', color: '#fff' }}>Admin</span></div>
        {NAV.map(([to, label, icon, end], index) => (
          <span key={to} style={{ display: 'contents' }}>
            {index === 4 ? <div className="sep">Pricing and config</div> : null}
            <NavLink to={to} end={end} className={({ isActive }) => 'nav' + (isActive ? ' on' : '')}>
              <Glyph n={icon} /><span className="label">{label}</span>
            </NavLink>
          </span>
        ))}
        <div className="sep">Market preview</div>
        <div className="seg" style={{ background: 'rgba(255,255,255,.08)' }}>
          {['IN', 'US'].map((item) => <button key={item} className={market === item ? 'on' : ''} style={{ color: market === item ? 'var(--ink)' : '#aaa' }} onClick={() => chooseMarket(item)}>{item}</button>)}
        </div>
        <div className="who">
          <b style={{ fontSize: 13 }}>{user.name}</b>
          <button type="button" onClick={signOut}>Sign out</button>
        </div>
      </nav>
      <main className="dmain">
        {error ? <div className="dpad"><div className="kpi"><b>Could not load the admin data.</b><p className="p" style={{ marginTop: 8 }}>{error}</p></div></div> : null}
        {!settings && !error ? <div className="dpad"><div className="kpi empty">Loading the control panel…</div></div> : null}
        {settings ? (
          <Routes>
            <Route path="/" element={<Overview tenants={tenants} />} />
            <Route path="requests" element={<EmptyBoard title="Service requests" columns={['Received', 'Reviewing', 'Creatives approval', 'Live', 'Completed']} note="Requests appear here when an agent pays for a service. None have been created." />} />
            <Route path="tickets" element={<EmptyTable title="Set-up tickets" headers={['Agent', 'Type', 'Platforms', 'Call slot', 'Progress', 'Owner']} note="Connection tickets appear when an agent asks LTAB to connect an account." />} />
            <Route path="agents" element={<Agents tenants={tenants} plans={settings.plans?.items || []} onCreate={() => setCreating(true)} onStatus={async (tenant, status) => { await api('/api/admin/tenants/' + tenant.id, { method: 'PATCH', body: { status } }); await load(); setToast(tenant.name + ' is ' + status + '.'); }} onPlan={async (tenant, planKey) => { await api('/api/admin/tenants/' + tenant.id, { method: 'PATCH', body: { planKey } }); await load(); const name = (settings.plans?.items || []).find((item) => item.k === planKey)?.n; setToast(name ? tenant.name + ' is on ' + name + '.' : tenant.name + ' has no plan.'); }} />} />
            <Route path="fees" element={<Fees value={settings.fees} market={market} onSave={(value) => save('fees', value)} />} />
            <Route path="packages" element={<Packages value={settings.packages} market={market} onSave={(value) => save('packages', value)} />} />
            <Route path="services" element={<Services value={settings.services} onSave={(value) => save('services', value)} />} />
            <Route path="plans" element={<Plans value={settings.plans} market={market} onSave={(value) => save('plans', value)} />} />
            <Route path="credits" element={<Credits value={settings.credits} onSave={(value) => save('credits', value)} />} />
            <Route path="themes" element={<Themes value={settings.themes} onSave={(value) => save('themes', value)} />} />
            <Route path="sheets" element={<AdminSheets />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
        ) : null}
      </main>
      <Toast message={toast} onDone={() => setToast('')} />
      {creating ? <CreateTenant onClose={() => setCreating(false)} onCreated={async () => { setCreating(false); await load(); setToast('Workspace created.'); }} /> : null}
    </div>
  );
}

function Top({ title, children }) {
  return <div className="dtop"><h1>{title}</h1>{children}<Av ini="LT" s={38} i={3} /></div>;
}

function Overview({ tenants }) {
  const active = tenants.filter((tenant) => tenant.status === 'active').length;
  return (
    <>
      <Top title="LTAB · Admin" />
      <div className="dpad dgrid">
        <div className="dgrid kpis" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
          {[['Active workspaces', String(active), tenants.length + ' total'], ['MRR', '—', 'Billing is not connected'], ['Ad spend managed', '—', 'No campaigns yet'], ['Service-fee revenue', '—', 'No invoices yet']].map(([label, value, note]) => (
            <div key={label} className="kpi"><div className="m9">{label}</div><div className="v">{value}</div><div className="s">{note}</div></div>
          ))}
        </div>
        <div className="kpi">
          <b>Workspaces</b>
          {tenants.length === 0 ? <p className="empty">No workspaces yet. Create one from Agents.</p> : tenants.slice(0, 6).map((tenant) => (
            <div key={tenant.id} className="row g10" style={{ padding: '10px 0', borderTop: '1px solid var(--line)', marginTop: 8 }}>
              <Av ini={tenant.name.slice(0, 2).toUpperCase()} s={30} />
              <div className="grow"><b style={{ fontSize: 13 }}>{tenant.name}</b><div className="p12">{tenant.slug}.hisync.site · {tenant.market}</div></div>
              <span className={'tag ' + (tenant.status === 'active' ? 'mint' : 'or')}><i />{tenant.status}</span>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function EmptyBoard({ title, columns, note }) {
  return (
    <>
      <Top title={title} />
      <div className="dpad">
        <div className="board">{columns.map((column) => <div key={column} className="col" style={{ background: 'var(--paper)', boxShadow: 'var(--sh-hair)' }}><b>{column}</b><p className="p12" style={{ marginTop: 12 }}>None</p></div>)}</div>
        <p className="p12" style={{ marginTop: 12 }}>{note}</p>
      </div>
    </>
  );
}

function EmptyTable({ title, headers, note }) {
  return (
    <>
      <Top title={title} />
      <div className="dpad">
        <table className="tbl"><thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead><tbody><tr><td colSpan={headers.length} className="empty">{note}</td></tr></tbody></table>
      </div>
    </>
  );
}

function Agents({ tenants, plans, onCreate, onStatus, onPlan }) {
  const [pending, setPending] = useState(null);
  const [query, setQuery] = useState('');
  const rows = tenants.filter((tenant) => tenant.name.toLowerCase().includes(query.toLowerCase()) || tenant.slug.includes(query.toLowerCase()));
  return (
    <>
      <Top title="Agents">
        <form className="dsearch" onSubmit={(event) => event.preventDefault()}><Glyph n="search" s={16} /><input aria-label="Search workspaces" placeholder="Search agents" value={query} onChange={(event) => setQuery(event.target.value)} /></form>
        <button className="btn pri sm" onClick={onCreate}>Create workspace</button>
      </Top>
      <div className="dpad">
        <table className="tbl"><thead><tr>{['Workspace', 'Market', 'Plan', 'Site', 'Status', ''].map((header) => <th key={header}>{header}</th>)}</tr></thead>
          <tbody>{rows.map((tenant, index) => (
            <tr key={tenant.id}><td><div className="row g10"><Av ini={tenant.name.slice(0, 2).toUpperCase()} s={30} i={index} /><b>{tenant.name}</b></div></td>
              <td>{tenant.market}</td>
              <td><select className="ci" aria-label={'Plan for ' + tenant.name} value={tenant.planKey || ''} onChange={(event) => onPlan(tenant, event.target.value || null)}>{[<option key="none" value="">None</option>, ...plans.map((plan) => <option key={plan.k} value={plan.k}>{plan.n}</option>)]}</select></td>
              <td>{tenant.slug}.hisync.site</td>
              <td><span className={'tag ' + (tenant.status === 'active' ? 'mint' : 'or')}><i />{tenant.status}</span></td>
              <td><button className="btn soft xs" onClick={() => setPending(tenant)}>{tenant.status === 'active' ? 'Suspend' : 'Reactivate'}</button></td></tr>
          ))}
          {rows.length === 0 ? <tr><td colSpan={6} className="empty">No workspaces match.</td></tr> : null}
          </tbody></table>
      </div>
      {pending ? (
        <Dialog title={pending.status === 'active' ? 'Suspend ' + pending.name + '?' : 'Reactivate ' + pending.name + '?'} onClose={() => setPending(null)}>
          <p className="p" style={{ marginTop: 10 }}>{pending.status === 'active' ? 'People in this workspace can sign in and see that it is suspended. They cannot change records.' : 'People in this workspace can work again.'}</p>
          <div className="row g8" style={{ marginTop: 18, justifyContent: 'flex-end' }}>
            <button className="btn soft sm" onClick={() => setPending(null)}>Cancel</button>
            <button className="btn pri sm" onClick={async () => { await onStatus(pending, pending.status === 'active' ? 'suspended' : 'active'); setPending(null); }}>Confirm</button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}

function CreateTenant({ onClose, onCreated }) {
  const [form, setForm] = useState({ name: '', slug: '', market: 'IN', adminName: '', adminEmail: '', adminPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <Dialog title="Create workspace" onClose={onClose}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
          await api('/api/admin/tenants', { method: 'POST', body: form });
          await onCreated();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      }}>
        {[['name', 'Workspace name'], ['slug', 'Site slug'], ['adminName', 'Admin name'], ['adminEmail', 'Admin email'], ['adminPassword', 'Temporary password']].map(([key, label]) => (
          <label key={key} className="field"><span>{label}</span><input className="ni" type={key === 'adminPassword' ? 'password' : key === 'adminEmail' ? 'email' : 'text'} value={form[key]} onChange={set(key)} required minLength={key === 'adminPassword' ? 10 : 2} /></label>
        ))}
        <label className="field"><span>Market</span>
          <select className="ni" value={form.market} onChange={set('market')}><option value="IN">India</option><option value="US">United States</option></select>
        </label>
        {error ? <p className="err">{error}</p> : null}
        <div className="row g8" style={{ marginTop: 18, justifyContent: 'flex-end' }}>
          <button className="btn soft sm" type="button" onClick={onClose}>Cancel</button>
          <button className="btn pri sm" disabled={busy} type="submit">{busy ? 'Creating…' : 'Create'}</button>
        </div>
      </form>
    </Dialog>
  );
}

function SaveBar({ onSave, onReset }) {
  return <div className="save"><button className="btn soft sm" type="button" onClick={onReset}>Discard</button><button className="btn pri sm" type="button" onClick={onSave}>Save changes</button></div>;
}

function Fees({ value, market, onSave }) {
  const [draft, setDraft] = useState(value);
  const money = market === 'IN' ? (amount) => '₹' + Number(amount).toLocaleString('en-IN') : (amount) => '$' + Number(amount).toLocaleString('en-US');
  const local = draft.markets[market];
  const spends = market === 'IN' ? [5000, 10000, 15000, 100000] : [500, 1000, 1500, 10000];
  const fee = (spend) => draft.mode === 'flat' ? local.flat : draft.mode === 'pct' ? Math.max(spend * draft.pct / 100, local.minFee) : Math.max(spend * draft.pct / 100, local.flat);
  return (
    <>
      <Top title="Service fee" />
      <div className="dpad dgrid split" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <div className="stack g16">
          <p className="p">The fee LTAB charges on top of ad spend. Agents see it as its own line.</p>
          <div className="row g8 wrap">
            {[['pct', '% of ad spend'], ['flat', 'Flat per month'], ['max', 'Whichever is higher']].map(([key, label]) => <button key={key} className={'fee-opt' + (draft.mode === key ? ' on' : '')} onClick={() => setDraft({ ...draft, mode: key })}><b>{label}</b></button>)}
          </div>
          {draft.mode !== 'flat' ? <div className="kpi"><div className="row between"><b>Percentage</b><span className="d d28">{draft.pct}%</span></div><input className="slider" type="range" min="5" max="30" value={draft.pct} onChange={(event) => setDraft({ ...draft, pct: Number(event.target.value) })} /></div> : null}
          {draft.mode !== 'pct' ? <label className="kpi"><b>Flat fee / month</b><input className="ni" style={{ marginTop: 10 }} value={local.flat} onChange={(event) => setDraft({ ...draft, markets: { ...draft.markets, [market]: { ...local, flat: Number(event.target.value) || 0 } } })} /></label> : null}
          {draft.mode === 'pct' ? <label className="kpi"><b>Minimum fee / month</b><input className="ni" style={{ marginTop: 10 }} value={local.minFee} onChange={(event) => setDraft({ ...draft, markets: { ...draft.markets, [market]: { ...local, minFee: Number(event.target.value) || 0 } } })} /></label> : null}
        </div>
        <div className="kpi" style={{ background: 'var(--ink)', color: '#fff' }}>
          <div className="m9" style={{ color: 'var(--muted-inv)' }}>Preview · {market}</div>
          <table style={{ width: '100%', marginTop: 14, borderCollapse: 'collapse' }}>
            <tbody>{spends.map((spend) => <tr key={spend} style={{ borderTop: '1px solid rgba(255,255,255,.1)' }}><td style={{ padding: '12px 0' }}>{money(spend)}</td><td style={{ color: 'var(--orange)' }}>{money(fee(spend))}</td><td><b>{money(spend + fee(spend))}</b></td></tr>)}</tbody>
          </table>
        </div>
      </div>
      <SaveBar onSave={() => onSave(draft)} onReset={() => setDraft(value)} />
    </>
  );
}

function Packages({ value, market, onSave }) {
  const [draft, setDraft] = useState(value);
  const spendKey = market === 'IN' ? 'spendIN' : 'spendUS';
  return (
    <>
      <Top title="Ad packages" />
      <div className="dpad">
        <table className="tbl"><thead><tr>{['Name', 'Monthly spend', 'Est. reach', 'Est. leads', 'Visible'].map((header) => <th key={header}>{header}</th>)}<th></th></tr></thead>
          <tbody>{draft.items.map((item, index) => (
            <tr key={item.k}>
              <td><input className="ci" value={item.n} onChange={(event) => update(index, { n: event.target.value })} /></td>
              <td><input className="ci" value={item[spendKey]} onChange={(event) => update(index, { [spendKey]: event.target.value })} /></td>
              <td><input className="ci" value={item.reach} onChange={(event) => update(index, { reach: event.target.value })} /></td>
              <td><input className="ci" value={item.leads} onChange={(event) => update(index, { leads: event.target.value })} /></td>
              <td><Tog on={item.visible} label={'Show ' + item.n} onClick={() => update(index, { visible: !item.visible })} /></td>
              <td></td>
            </tr>
          ))}</tbody></table>
      </div>
      <SaveBar onSave={() => onSave(draft)} onReset={() => setDraft(value)} />
    </>
  );
  function update(index, patch) {
    setDraft({ ...draft, items: draft.items.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item) });
  }
}

function Services({ value, onSave }) {
  const [draft, setDraft] = useState(value);
  return (
    <>
      <Top title="Services and samples" />
      <div className="dpad stack g16">
        <table className="tbl"><thead><tr>{['Service', 'Description', 'Price', 'Active'].map((header) => <th key={header}>{header}</th>)}</tr></thead>
          <tbody>{draft.items.map((item, index) => (
            <tr key={item.k}><td>{item.n}</td><td><input className="ci" value={item.d} onChange={(event) => setDraft({ ...draft, items: draft.items.map((row, rowIndex) => rowIndex === index ? { ...row, d: event.target.value } : row) })} /></td><td>{item.price}</td><td><Tog on={item.active} label={item.n} onClick={() => setDraft({ ...draft, items: draft.items.map((row, rowIndex) => rowIndex === index ? { ...row, active: !row.active } : row) })} /></td></tr>
          ))}</tbody></table>
      </div>
      <SaveBar onSave={() => onSave(draft)} onReset={() => setDraft(value)} />
    </>
  );
}

function Plans({ value, market, onSave }) {
  const [draft, setDraft] = useState(value);
  const priceKey = market === 'IN' ? 'priceIN' : 'priceUS';
  return (
    <>
      <Top title="Plans" />
      <div className="dpad">
        <table className="tbl"><thead><tr><th>Plan</th><th>Price / month</th><th>Credits</th><th>Trial days</th><th>Seats</th></tr></thead>
          <tbody>{draft.items.map((plan, index) => (
            <tr key={plan.k}><td><b>{plan.n}</b></td>
              <td><input className="ci" value={plan[priceKey]} onChange={(event) => patch(index, { [priceKey]: event.target.value })} /></td>
              <td><input className="ci" value={plan.credits} onChange={(event) => patch(index, { credits: Number(event.target.value) || 0 })} /></td>
              <td><input className="ci" value={plan.trialDays} onChange={(event) => patch(index, { trialDays: Number(event.target.value) || 0 })} /></td>
              <td>{plan.seats}</td></tr>
          ))}</tbody></table>
      </div>
      <SaveBar onSave={() => onSave(draft)} onReset={() => setDraft(value)} />
    </>
  );
  function patch(index, change) {
    setDraft({ ...draft, items: draft.items.map((plan, planIndex) => planIndex === index ? { ...plan, ...change } : plan) });
  }
}

function Credits({ value, onSave }) {
  const [draft, setDraft] = useState(value);
  return (
    <>
      <Top title="Credit costs" />
      <div className="dpad stack g16" style={{ maxWidth: 820 }}>
        <p className="p">How many credits each action uses. The bot is off, so nothing is spending credits.</p>
        <table className="tbl"><thead><tr><th>Action</th><th>Credits</th><th>Event key</th></tr></thead>
          <tbody>{draft.costs.map((cost, index) => <tr key={cost.key}><td>{cost.action}</td><td><input className="ci" value={cost.credits} onChange={(event) => setDraft({ ...draft, costs: draft.costs.map((row, rowIndex) => rowIndex === index ? { ...row, credits: Number(event.target.value) || 0 } : row) })} /></td><td className="m9">{cost.key}</td></tr>)}</tbody></table>
        <div className="kpi">
          {[['stopAi', 'Stop replies at zero credits, keep receiving messages'], ['overdraft', 'Allow a 50-credit overdraft for Pro and Elite'], ['alerts', 'Alert at 35%, 20%, and 5%']].map(([key, label]) => (
            <div key={key} className="row between" style={{ padding: '10px 0', borderTop: '1px solid var(--line)' }}><span className="p13">{label}</span><Tog on={draft[key]} label={label} onClick={() => setDraft({ ...draft, [key]: !draft[key] })} /></div>
          ))}
        </div>
      </div>
      <SaveBar onSave={() => onSave(draft)} onReset={() => setDraft(value)} />
    </>
  );
}

function Themes({ value, onSave }) {
  const [draft, setDraft] = useState(value);
  return (
    <>
      <Top title="Site themes" />
      <div className="dpad dgrid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(220px,1fr))' }}>
        {draft.items.map((theme, index) => (
          <div key={theme.k} className="kpi">
            <div style={{ height: 120, borderRadius: 16, background: theme.bg, color: theme.fg, padding: 14, fontFamily: theme.font, fontSize: 22, lineHeight: 1.05 }}>Homes, chosen with care.<span style={{ display: 'block', width: 40, height: 8, borderRadius: 99, background: theme.ac, marginTop: 10 }} /></div>
            <div className="row between" style={{ marginTop: 10 }}><b>{theme.n}</b><Tog on={theme.on} label={theme.n} onClick={() => setDraft({ ...draft, items: draft.items.map((item, itemIndex) => itemIndex === index ? { ...item, on: !item.on } : item) })} /></div>
            <div className="m9" style={{ marginTop: 4 }}>{theme.bg} · {theme.fg} · {theme.ac}</div>
          </div>
        ))}
      </div>
      <SaveBar onSave={() => onSave(draft)} onReset={() => setDraft(value)} />
    </>
  );
}
