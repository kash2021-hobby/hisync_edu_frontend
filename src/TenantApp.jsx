import { createContext, useContext, useEffect, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { hasPermission, roleLabel } from './shared/index.js';
import { api } from './api.js';
import { DeskToday, TeamPanel, WebhookPanel } from './crm.jsx';
import { DeskEnquiries } from './enquiries.jsx';
import {
  DeskCallScripts, DeskCourses, DeskDemos, DeskFees, DeskFields, DeskFollowups, DeskPool, DeskTeam,
} from './coaching.jsx';
import { DeskInbox } from './inbox.jsx';
import { MetaLeadAdsPanel } from './leadAds.jsx';
import { SheetsPanel } from './sheets.jsx';
import { SAMPLE, propById } from './data/sample.js';
import { useSession } from './session.jsx';
import { Av, Credit, Dialog, Glyph, Photo, Pi, Ring, StatusTag, Tog, Toast, scoreC, scoreL } from './ui.jsx';

const Chrome = createContext(null);

const NAV_GROUPS = [
  {
    g: 'Workspace',
    items: [
      ['/app', 'Today', 'grid', true, null],
      ['/app/enquiries', 'Enquiries', 'inbox', false, 'leads.view'],
      ['/app/follow-ups', 'Follow-ups', 'clock', false, 'followups.manage'],
      ['/app/demos', 'Demo classes', 'play', false, 'demos.manage'],
      ['/app/fees', 'Fees & enrolment', 'wallet', false, 'fees.view'],
      ['/app/inbox', 'Inbox', 'chat', false, 'inbox.access'],
    ],
  },
  {
    g: 'Manager',
    items: [
      ['/app/pool', 'Lead pool', 'split', false, 'leads.assign'],
      ['/app/team', 'Team & access', 'users', false, 'team.manage'],
    ],
  },
  {
    g: 'Configure',
    items: [
      ['/app/courses', 'Courses & batches', 'book', false, 'courses.manage'],
      ['/app/fields', 'Fields & rules', 'sliders', false, 'settings.manage'],
      ['/app/call-scripts', 'Call scripts', 'phone', false, 'scripts.manage'],
      ['/app/grow', 'Grow · LTAB', 'rocket', false, 'settings.manage'],
      ['/app/settings', 'AI & settings', 'gear', false, 'settings.manage'],
    ],
  },
];

function initials(name) {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

export function TenantApp() {
  const { user, signOut } = useSession();
  const membership = user.memberships?.[0];
  const role = membership?.role;
  const allow = (perm) => (!perm ? true : hasPermission(membership, perm));
  const write = allow('leads.create');
  const manage = allow('team.manage') || allow('leads.assign');
  const admin = role === 'tenant_admin';
  const canInbox = allow('inbox.access');
  const market = membership?.tenantMarket || 'IN';
  const [preview, setPreview] = useState(() => structuredClone(SAMPLE[market] || SAMPLE.IN));
  const [query, setQuery] = useState('');
  const [toast, setToast] = useState('');
  const [leadView, setLeadView] = useState('table');
  const [source, setSource] = useState('All sources');
  const [adding, setAdding] = useState(false);
  const [handoff, setHandoff] = useState(0);
  const [settings, setSettings] = useState({ comments: true, dms: true, reviews: true, book: true, away: true, link: true, price: true, comp: true, delay: 3 });
  useEffect(() => {
    if (!canInbox) return undefined;
    let stop = false;
    const load = () => api('/api/threads?filter=all').then((data) => { if (!stop) setHandoff(data.handoffCount || 0); }).catch(() => {});
    load();
    const timer = setInterval(load, 15000);
    return () => { stop = true; clearInterval(timer); };
  }, [canInbox]);
  const notice = (message) => setToast(message);

  if (membership?.tenantStatus === 'suspended') {
    return (
      <main className="gate" style={{ gridTemplateColumns: '1fr' }}>
        <form>
          <h1 className="d" style={{ fontSize: 40 }}>This workspace is suspended.</h1>
          <p className="p" style={{ marginTop: 12 }}>Ask HISYNC support to reactivate {membership.tenantName}. Your records stay in place.</p>
          <button className="btn ink sm" style={{ marginTop: 20 }} type="button" onClick={signOut}>Sign out</button>
        </form>
      </main>
    );
  }

  const first = user.name.split(' ')[0];

  return (
    <div className="dsk">
      <nav className="dnav">
        <div className="brand">
          <span className="glyph"><Glyph n="target" s={15} /></span>
          <b>HISYNC</b>
        </div>
        <div className="tenant"><span className="dot" />{membership.tenantName}</div>
        {NAV_GROUPS.map((group) => {
          const visibleItems = group.items.filter(([, , , , perm]) => allow(perm));
          if (!visibleItems.length) return null;
          return (
            <div key={group.g}>
              <div className="sgroup">{group.g}</div>
              {visibleItems.map(([to, label, icon, end]) => (
                <NavLink key={to} to={to} end={Boolean(end)} className={({ isActive }) => 'nav' + (isActive ? ' on' : '')} style={{ textDecoration: 'none' }}>
                  <Glyph n={icon} /><span className="label">{label}</span>
                  {to === '/app/inbox' && handoff > 0 ? <span className="n">{handoff}</span> : null}
                </NavLink>
              ))}
            </div>
          );
        })}
        <div className="who">
          <div className="meta m9" style={{ color: 'var(--muted-inv)' }}>{roleLabel(role)} · Admissions</div>
          <b style={{ fontSize: 13 }}>{user.name}</b>
          <button type="button" onClick={signOut}>Sign out</button>
        </div>
      </nav>
      <Chrome.Provider value={{ query, setQuery }}>
      <main className="dmain">
        <Routes>
          <Route path="/" element={<DeskToday first={first} />} />
          <Route path="inbox" element={allow('inbox.access') ? <DeskInbox write={allow('inbox.access')} onNotice={notice} query={query} setQuery={setQuery} /> : <Navigate to="/app" replace />} />
          <Route path="enquiries" element={allow('leads.view') ? <DeskEnquiries query={query} write={write} canPrivateNotes={allow('leads.private_notes')} onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="enquiries/:id" element={allow('leads.view') ? <DeskEnquiries query={query} write={write} canPrivateNotes={allow('leads.private_notes')} onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="follow-ups" element={allow('followups.manage') ? <DeskFollowups onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="demos" element={allow('demos.manage') ? <DeskDemos onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="fees" element={allow('fees.view') ? <DeskFees onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="pool" element={allow('leads.assign') ? <DeskPool write={allow('leads.assign')} onNotice={notice} membership={membership} /> : <Navigate to="/app" replace />} />
          <Route path="team" element={allow('team.manage') ? <DeskTeam onNotice={notice} membership={membership} /> : <Navigate to="/app" replace />} />
          <Route path="courses" element={allow('courses.manage') ? <DeskCourses onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="fields" element={allow('settings.manage') ? <DeskFields onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="call-scripts" element={allow('scripts.manage') ? <DeskCallScripts write={allow('scripts.manage')} onNotice={notice} /> : <Navigate to="/app" replace />} />
          <Route path="leads" element={<Navigate to="/app/enquiries" replace />} />
          <Route path="leads/:id" element={<LeadRedirect />} />
          <Route path="calendar" element={<Navigate to="/app" replace />} />
          <Route path="listings" element={<Navigate to="/app" replace />} />
          <Route path="site" element={<Navigate to="/app" replace />} />
          <Route path="grow" element={allow('settings.manage') ? <Grow data={preview} manage={manage} onAction={notice} /> : <Navigate to="/app" replace />} />
          <Route path="settings" element={allow('settings.manage') ? <Settings settings={settings} setSettings={setSettings} admin={admin} write={allow('settings.manage')} membership={membership} onNotice={notice} market={market} /> : <Navigate to="/app" replace />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Routes>
      </main>
      </Chrome.Provider>
      <Toast message={toast} onDone={() => setToast('')} />
      {adding ? <AddLead onClose={() => setAdding(false)} onSave={(lead) => { setPreview({ ...preview, leads: [lead, ...preview.leads] }); setAdding(false); notice('Added to this preview. It is not stored for the workspace.'); }} /> : null}
    </div>
  );
}

function LeadRedirect() {
  const { id } = useParams();
  return <Navigate to={`/app/enquiries/${id}`} replace />;
}

function Top({ title, children }) {
  const { query, setQuery } = useContext(Chrome);
  const navigate = useNavigate();
  return (
    <div className="dtop">
      <h1>{title}</h1>
      {children}
      <form className="dsearch" onSubmit={(event) => { event.preventDefault(); navigate('/app/enquiries'); }}>
        <Glyph n="search" s={16} />
        <input aria-label="Search enquiries" placeholder="Search enquiries…" value={query} onChange={(event) => { setQuery(event.target.value); navigate('/app/enquiries'); }} />
      </form>
    </div>
  );
}

function Today({ data, first, onOpen }) {
  const counts = [18, 12, 6, 5, 3, 2];
  const needs = data.threads.filter((thread) => thread.st === 'handoff');
  return (
    <>
      <Top title={'Morning, ' + first}><Credit n={(data.credits.total - data.credits.used).toLocaleString()} /></Top>
      <div className="dpad dgrid">
        <div className="dgrid kpis" style={{ gridTemplateColumns: '1.4fr 1fr 1fr 1fr' }}>
          <div className="kpi" style={{ background: 'var(--ink)', color: '#fff' }}><span className="tag" style={{ background: 'rgba(255,255,255,.1)', color: 'var(--mint)' }}><span className="live" />Preview</span><div className="v">38 replies · <span className="o">3 visits</span></div><div className="s" style={{ color: 'var(--muted-inv)' }}>Sample activity · replies are not being sent</div></div>
          <div className="kpi"><div className="m9">New enquiries · 7d</div><div className="v">46</div><div className="s">Sample · +18% vs last week</div></div>
          <div className="kpi"><div className="m9">Visits booked · 7d</div><div className="v">11</div><div className="s">Sample · 7 by HISYNC · 4 by you</div></div>
          <div className="kpi"><div className="m9">Link opens · 7d</div><div className="v">212</div><div className="s">Sample · avg 3m 40s per open</div></div>
        </div>
        <div className="dgrid split" style={{ gridTemplateColumns: '1.4fr 1fr' }}>
          <div className="kpi">
            <div className="row between"><b>Pipeline</b><NavLink className="btn soft xs" to="/app/enquiries" style={{ textDecoration: 'none' }}>Open enquiries</NavLink></div>
            <div className="row g8" style={{ marginTop: 14 }}>
              {data.stages.map((stage, index) => (
                <div key={stage.k} style={{ flex: 1 }}><div style={{ height: 120, display: 'flex', alignItems: 'flex-end' }}><div style={{ width: '100%', height: counts[index] * 6, borderRadius: 12, background: 'var(--' + stage.c + ')' }} /></div><div className="d d24" style={{ marginTop: 8 }}>{counts[index]}</div><div className="m9">{stage.n}</div></div>
              ))}
            </div>
          </div>
          <div className="kpi">
            <div className="row between"><b>Needs you</b><span className="tag or">{needs.length}</span></div>
            <div className="stack g8" style={{ marginTop: 12 }}>
              {needs.map((thread) => (
                <NavLink key={thread.id} className="trow" to="/app/inbox" style={{ background: 'var(--orange-wash)', textDecoration: 'none', color: 'inherit' }}><Pi k={thread.k} s={34} /><div className="grow"><b style={{ fontSize: 13 }}>{thread.who}</b><div className="p12">{thread.q}</div></div></NavLink>
              ))}
              {needs.length === 0 ? <p className="p12">Nothing is waiting.</p> : null}
            </div>
          </div>
        </div>
        <div className="dgrid thirds" style={{ gridTemplateColumns: '1fr 1fr 1fr' }}>
          <div className="kpi"><b>Today’s visits</b>
            {data.leads.filter((lead) => lead.when).map((lead) => <button key={lead.id} className="row g10" style={{ padding: '10px 0', borderTop: '1px solid var(--line)', marginTop: 8, width: '100%' }} onClick={onOpen}><b style={{ width: 90, fontSize: 13 }}>{lead.when.replace('Sat ', '')}</b><div className="grow" style={{ textAlign: 'left' }}><b style={{ fontSize: 13 }}>{lead.name}</b><div className="p12">{propById(data, lead.prop).name}</div></div></button>)}
          </div>
          <div className="kpi"><b>Hottest enquiries</b>
            {data.leads.slice().sort((a, b) => b.score - a.score).slice(0, 4).map((lead, index) => <div key={lead.id} className="row g10" style={{ padding: '8px 0', borderTop: '1px solid var(--line)', marginTop: 6 }}><Av ini={lead.ini} s={30} i={index} /><div className="grow"><b style={{ fontSize: 13 }}>{lead.name}</b><div className="p12">{lead.need}</div></div><b style={{ color: scoreC(lead.score) }}>{lead.score}</b></div>)}
          </div>
          <div className="kpi" style={{ background: 'var(--violet-t)', boxShadow: 'none' }}>
            <div className="row between"><b>Ads by LTAB</b><span className="tag" style={{ background: '#fff' }}>Sample</span></div>
            <div className="d d24" style={{ marginTop: 10 }}>{data.camp.name}</div>
            <div className="row g20" style={{ marginTop: 14 }}>{[[data.camp.leads, 'Leads'], [data.camp.cpl, 'CPL'], [data.camp.spend, 'Spent']].map(([value, label]) => <div key={label}><div className="d d24">{value}</div><div className="m9">{label}</div></div>)}</div>
            <NavLink className="btn ink sm" style={{ marginTop: 16, textDecoration: 'none' }} to="/app/grow">Manage</NavLink>
          </div>
        </div>
      </div>
    </>
  );
}

function Leads({ data, view, setView, source, setSource, query, write, onAdd }) {
  const sources = ['All sources', 'Instagram', 'Facebook', 'WhatsApp', 'Meta ads', 'Google', 'Sheets'];
  const rows = data.leads.filter((lead) => {
    const sourceOk = source === 'All sources' || lead.srcN.toLowerCase().includes(source.toLowerCase().slice(0, 5));
    const text = (lead.name + ' ' + lead.need + ' ' + propById(data, lead.prop).name).toLowerCase();
    return sourceOk && text.includes(query.toLowerCase());
  });
  return (
    <>
      <Top title="Enquiries">
        <div className="seg" style={{ width: 200 }}><button className={view === 'table' ? 'on' : ''} onClick={() => setView('table')}>Table</button><button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>Pipeline</button></div>
        {write ? <button className="btn pri sm" onClick={onAdd}>+ Add enquiry</button> : null}
      </Top>
      <div className="dpad">
        <div className="row g6 wrap" style={{ marginBottom: 14 }}>{sources.map((item) => <button key={item} className={'chip' + (source === item ? ' on' : '')} onClick={() => setSource(item)}>{item}</button>)}</div>
        {rows.length === 0 ? <div className="kpi empty">No enquiries match this search.</div> : null}
        {view === 'table' ? (
          <table className="tbl"><thead><tr>{['Lead', 'Source', 'Stage', 'Interested in', 'Budget', 'Score', 'Last activity'].map((heading) => <th key={heading}>{heading}</th>)}</tr></thead>
            <tbody>{rows.map((lead, index) => {
              const stage = data.stages.find((item) => item.k === lead.stage);
              return (
                <tr key={lead.id}><td><div className="row g10"><Av ini={lead.ini} s={32} i={index} /><div><b>{lead.name}</b><div className="p12">{lead.need}</div></div></div></td>
                  <td><div className="row g6"><Pi k={lead.src} s={22} />{lead.srcN}</div></td>
                  <td><span className={'tag ' + { sky: 'sky', violet: 'vio', sun: 'sun', mint: 'mint', pink: 'pink' }[stage.c]}><i />{stage.n}</span></td>
                  <td>{propById(data, lead.prop).name}</td><td>{lead.budget}</td>
                  <td><div className="row g8"><div className="meter" style={{ width: 60 }}><i style={{ width: lead.score + '%', '--c': scoreC(lead.score) }} /></div><b style={{ color: scoreC(lead.score) }}>{lead.score}</b></div></td>
                  <td className="p12">{lead.last} ago</td></tr>
              );
            })}</tbody></table>
        ) : (
          <div className="board">{data.stages.map((stage) => (
            <div key={stage.k} className="col" style={{ background: 'var(--' + stage.c + '-t)' }}>
              <div className="row between" style={{ padding: '2px 4px 10px' }}><b>{stage.n}</b><span className="m9">{rows.filter((lead) => lead.stage === stage.k).length}</span></div>
              <div className="stack g8">{rows.filter((lead) => lead.stage === stage.k).map((lead) => <div key={lead.id} className="card" style={{ padding: 12, boxShadow: 'none' }}><div className="row between"><b style={{ fontSize: 13 }}>{lead.name}</b><b style={{ color: scoreC(lead.score) }}>{lead.score}</b></div><div className="p12">{propById(data, lead.prop).name} · {lead.budget}</div></div>)}</div>
            </div>
          ))}</div>
        )}
      </div>
    </>
  );
}

function AddLead({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [need, setNeed] = useState('');
  const [budget, setBudget] = useState('');
  return (
    <Dialog title="Add enquiry" onClose={onClose}>
      <form onSubmit={(event) => {
        event.preventDefault();
        onSave({ id: crypto.randomUUID(), name, ini: initials(name), src: 'sheets', srcN: 'Manual', stage: 'new', score: 0, prop: 'p1', budget: budget || '—', need, when: '', last: 'now', note: 'Added from the desktop shell' });
      }}>
        <label className="field"><span>Name</span><input className="ni" value={name} onChange={(event) => setName(event.target.value)} required /></label>
        <label className="field"><span>Looking for</span><input className="ni" value={need} onChange={(event) => setNeed(event.target.value)} required /></label>
        <label className="field"><span>Budget</span><input className="ni" value={budget} onChange={(event) => setBudget(event.target.value)} /></label>
        <div className="row g8" style={{ marginTop: 18, justifyContent: 'flex-end' }}>
          <button className="btn soft sm" type="button" onClick={onClose}>Cancel</button>
          <button className="btn pri sm" type="submit">Save enquiry</button>
        </div>
      </form>
    </Dialog>
  );
}

function Calendar({ data }) {
  const days = ['Mon 18', 'Tue 19', 'Wed 20', 'Thu 21', 'Fri 22', 'Sat 23', 'Sun 24'];
  const hours = ['10 AM', '11', '12 PM', '1', '2', '3', '4', '5', '6'];
  const events = [[5, 1, data.leads[0].name, 'sun'], [2, 2, 'Blocked', 'busy'], [3, 5, data.leads[1].name, 'sun']];
  return (
    <>
      <Top title="Calendar"><span className="tag sky"><i />Calendar not connected</span></Top>
      <div className="dpad">
        <div style={{ background: '#fff', borderRadius: 24, boxShadow: 'var(--sh-hair)', display: 'grid', gridTemplateColumns: '60px repeat(7,1fr)', overflow: 'auto' }}>
          <div />{days.map((day) => <div key={day} style={{ padding: 12, fontWeight: 800, fontSize: 13, borderLeft: '1px solid var(--line)' }}>{day}</div>)}
          {hours.map((hour, hourIndex) => (
            <div key={hour} style={{ display: 'contents' }}>
              <div className="m9" style={{ padding: 8, borderTop: '1px solid var(--line)', height: 56 }}>{hour}</div>
              {days.map((day, dayIndex) => {
                const event = events.find((item) => item[0] === dayIndex && item[1] === hourIndex);
                return <div key={day} style={{ borderTop: '1px solid var(--line)', borderLeft: '1px solid var(--line)', minHeight: 56, padding: 4 }}>{event ? <div style={{ borderRadius: 12, background: event[3] === 'busy' ? 'rgba(18,18,18,.06)' : 'var(--sun-t)', padding: '6px 8px', fontSize: 11.5, fontWeight: 700, color: event[3] === 'busy' ? 'var(--muted)' : 'var(--sun-ink)' }}>{event[2]}</div> : null}</div>;
              })}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function Listings({ data, write, onAction }) {
  return (
    <>
      <Top title="Listings">{write ? <button className="btn pri sm" onClick={() => onAction('Property upload arrives with the listings module.')}>+ Add property</button> : null}</Top>
      <div className="dpad dgrid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>
        {data.props.map((property) => (
          <article key={property.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <Photo n={property.img} h={180}><span className="tag" style={{ position: 'absolute', left: 12, top: 12, background: '#fff' }}>{property.status}</span></Photo>
            <div style={{ padding: 14 }}><div className="row between"><b style={{ fontSize: 16 }}>{property.name}</b><span className="d d20">{property.from}</span></div><div className="p12">{property.type} · {property.loc}</div>
              <div className="row g16" style={{ marginTop: 12 }}>{[[property.views, 'views'], [property.leads, 'leads']].map(([value, label]) => <div key={label}><b>{value}</b> <span className="p12">{label}</span></div>)}</div>
              <div className="row g6" style={{ marginTop: 12 }}><button className="btn soft xs grow" onClick={() => onAction('Editing opens with the listings module.')}>Edit</button><button className="btn soft xs grow" onClick={() => onAction('The public page is not published yet.')}>Preview</button></div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}

function Grow({ data, manage, onAction }) {
  return (
    <>
      <Top title="Grow with LTAB">{manage ? <button className="btn pri sm" onClick={() => onAction('Service requests open when billing is connected.')}>New request</button> : null}</Top>
      <div className="dpad dgrid split" style={{ gridTemplateColumns: '1.3fr 1fr' }}>
        <div className="kpi" style={{ background: 'var(--violet-t)', boxShadow: 'none' }}>
          <div className="row between"><b>{data.camp.name}</b><span className="tag" style={{ background: '#fff' }}>Sample</span></div>
          <div className="row g4" style={{ marginTop: 18, height: 120, alignItems: 'flex-end' }}>{[1, 2, 1, 3, 2, 4, 2, 3, 1, 2, 3, 2].map((height, index) => <span key={index} style={{ flex: 1, height: height * 28, borderRadius: 6, background: 'var(--violet)' }} />)}</div>
          <div className="row g20" style={{ marginTop: 16 }}>{[[data.camp.leads, 'Leads'], [data.camp.cpl, 'Cost / lead'], [data.camp.spend + ' / ' + data.camp.of, 'Spend']].map(([value, label]) => <div key={label}><div className="d d24">{value}</div><div className="m9">{label}</div></div>)}</div>
        </div>
        <div className="stack g8">{data.services.map((service) => <button key={service.k} className="card row g12" style={{ width: '100%' }} onClick={() => onAction(service.n + ' can be requested once payments are connected.')}><span style={{ width: 42, height: 42, borderRadius: 13, background: 'var(--' + service.c + '-t)' }} /><div className="grow" style={{ textAlign: 'left' }}><b>{service.n}</b><div className="p12">{service.d}</div></div><span className="m9">{service.p}</span></button>)}</div>
      </div>
    </>
  );
}

function Settings({ settings, setSettings, admin, write, membership, onNotice, market }) {
  const [chatId, setChatId] = useState('');
  const [sending, setSending] = useState(false);
  const [plans, setPlans] = useState([]);
  const [planKey, setPlanKey] = useState('');
  const [planBusy, setPlanBusy] = useState(false);
  useEffect(() => {
    api('/api/reply-policy').then((data) => {
      const policy = data.policy || {};
      setSettings({
        comments: policy.comments,
        dms: policy.dms,
        reviews: policy.reviews,
        book: policy.book,
        away: policy.away,
        link: policy.link,
        price: policy.price,
        comp: policy.complaint,
        delay: policy.delayMin,
      });
    }).catch(() => {});
    api('/api/alerts').then((data) => {
      setChatId(data.alerts?.chatId || '');
      setSending(Boolean(data.alerts?.sending));
    }).catch(() => {});
    api('/api/catalog').then((data) => setPlans(data.plans?.items || [])).catch(() => setPlans([]));
    api('/api/tenant').then((data) => setPlanKey(data.tenant?.planKey || '')).catch(() => {});
  }, [setSettings]);
  const choosePlan = async (key) => {
    if (!admin || key === planKey) return;
    setPlanBusy(true);
    try {
      const saved = await api('/api/workspace/plan', { method: 'PATCH', body: { planKey: key } });
      setPlanKey(saved.planKey || '');
      const name = plans.find((item) => item.k === saved.planKey)?.n || 'That plan';
      onNotice(name + ' is active for this workspace. No card was charged.');
    } catch (error) {
      onNotice(error.message);
    } finally {
      setPlanBusy(false);
    }
  };
  const flip = (key) => setSettings({ ...settings, [key]: !settings[key] });
  const save = async () => {
    try {
      const saved = await api('/api/reply-policy', {
        method: 'PATCH',
        body: { ...settings, delayMin: settings.delay, complaint: settings.comp },
      });
      const alerts = await api('/api/alerts', { method: 'PATCH', body: { chatId } });
      setSending(Boolean(alerts.alerts?.sending));
      onNotice(saved.policy?.bot === 'disabled'
        ? (alerts.alerts?.sending ? 'Saved. New inbox alerts go to that Telegram chat. Replies stay off.' : 'Saved. Replies stay off, and Telegram alerts are not sending yet.')
        : 'Saved.');
    } catch (error) {
      onNotice(error.message);
    }
  };
  return (
    <>
      <Top title="AI & settings" />
      <div className="dpad stack g16" style={{ maxWidth: 720 }}>
        {admin ? <TeamPanel onNotice={onNotice} membership={membership} /> : null}
        {write ? <WebhookPanel onNotice={onNotice} /> : null}
        <div className="card">
          <div className="row between"><b>Plan</b><span className="tag">{plans.find((item) => item.k === planKey)?.n || 'No plan'}</span></div>
          <p className="p12" style={{ marginTop: 6 }}>Pro and Elite can connect a Google Sheet. Choosing a plan does not charge a card. Billing is not connected.</p>
          <div className="row g8" style={{ marginTop: 12 }}>{plans.map((plan) => (
            <button key={plan.k} type="button" className="card tap grow" disabled={!admin || planBusy} onClick={() => choosePlan(plan.k)} style={{ padding: 12, textAlign: 'left', boxShadow: plan.k === planKey ? '0 0 0 2px var(--ink)' : 'var(--sh-hair)' }}>
              <div className="b" style={{ fontSize: 13 }}>{plan.n}</div>
              <div className="d d20" style={{ marginTop: 4 }}>{market === 'US' ? plan.priceUS : plan.priceIN}</div>
            </button>
          ))}</div>
        </div>
        <MetaLeadAdsPanel write={write} onNotice={onNotice} />
        <SheetsPanel write={write} onNotice={onNotice} planKey={planKey} />
        <div className="kpi" style={{ background: 'var(--ink)', color: '#fff' }}><b>Replies are off</b><div className="p12" style={{ color: 'var(--muted-inv)' }}>These controls are saved for later. HISYNC will not answer anyone until the bot is switched on in a later release.</div></div>
        <div className="card" style={{ background: 'var(--sky-t)', boxShadow: 'none' }}>
          <div className="row between"><b>Comments</b><Tog on={settings.comments} label="Comments" onClick={() => flip('comments')} /></div>
          <div className="row between" style={{ marginTop: 14 }}><span className="m9">Wait</span><span className="d d28">{settings.delay} min</span></div>
          <input className="slider" type="range" min="0" max="30" value={settings.delay} onChange={(event) => setSettings({ ...settings, delay: Number(event.target.value) })} />
          <div className="row between" style={{ marginTop: 14 }}><div><b style={{ fontSize: 13 }}>Also DM the commenter</b></div><Tog on={settings.link} label="Also DM" onClick={() => flip('link')} /></div>
        </div>
        <div className="card" style={{ background: 'var(--mint-t)', boxShadow: 'none' }}>
          <div className="row between"><b>DMs and WhatsApp</b><Tog on={settings.dms} label="DMs" onClick={() => flip('dms')} /></div>
          <div className="row between" style={{ marginTop: 12 }}><div><b style={{ fontSize: 13 }}>Always try to book a visit</b><div className="p12">Offers 2 open slots</div></div><Tog on={settings.book} label="Book visits" onClick={() => flip('book')} /></div>
        </div>
        <div className="list">
          <div className="li"><div className="lt"><b>Google reviews</b><span>Thank 4–5 stars, hand 1–3 stars to you</span></div><Tog on={settings.reviews} label="Reviews" onClick={() => flip('reviews')} /></div>
          <div className="li"><div className="lt"><b>Only when I’m away</b><span>Pauses while you are active</span></div><Tog on={settings.away} label="Away only" onClick={() => flip('away')} /></div>
          <div className="li"><div className="lt"><b>Price negotiation</b></div><Tog on={settings.price} label="Price handoff" onClick={() => flip('price')} /></div>
          <div className="li"><div className="lt"><b>Complaint or angry tone</b></div><Tog on={settings.comp} label="Complaint handoff" onClick={() => flip('comp')} /></div>
        </div>
        <div className="card">
          <b style={{ fontSize: 13.5 }}>Telegram alerts</b>
          <p className="p12" style={{ marginTop: 6 }}>Optional. Leave this blank and nothing is queued. A chat id is the number Telegram shows for your chat.</p>
          <input className="ni" style={{ marginTop: 10 }} value={chatId} onChange={(event) => setChatId(event.target.value)} placeholder="Chat id" disabled={!write} />
          <p className="p12" style={{ marginTop: 8 }}>{sending ? 'This workspace will send new inbox alerts there.' : 'Alerts are saved here and are not leaving HISYNC until a platform bot token is configured.'}</p>
        </div>
        <div className="row g8" style={{ justifyContent: 'flex-end' }}>
          <button className="btn white sm" type="button" onClick={async () => { try { await api('/api/reply-policy/test', { method: 'POST', body: { text: 'hello' } }); } catch (error) { onNotice(error.message); } }}>Test HISYNC</button>
          {write ? <button className="btn pri sm" type="button" onClick={save}>Save reply rules</button> : null}
        </div>
      </div>
    </>
  );
}

