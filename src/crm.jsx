import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from './api.js';
import {
  ALL_PERMISSIONS,
  COUNSELLOR_ALLOWED_PERMISSIONS,
  DEFAULT_COUNSELLOR_PERMISSIONS,
  DEFAULT_MANAGER_PERMISSIONS,
  PERMISSION_GROUPS,
  roleLabel,
} from './shared/index.js';
import { useSession } from './session.jsx';
import { Av, Dialog, Glyph, Pi, Tog, scoreC, scoreL } from './ui.jsx';

const STAGES = [
  { k: 'new', n: 'New', c: 'sky' },
  { k: 'talking', n: 'Talking', c: 'violet' },
  { k: 'visit', n: 'Visit booked', c: 'sun' },
  { k: 'visited', n: 'Visited', c: 'mint' },
  { k: 'negotiation', n: 'Negotiation', c: 'pink' },
  { k: 'won', n: 'Won', c: 'mint' },
  { k: 'lost', n: 'Lost', c: 'ink' },
];
const STAGE_TAG = { sky: 'sky', violet: 'vio', sun: 'sun', mint: 'mint', pink: 'pink', ink: 'ink' };
const SOURCES = [
  ['', 'All sources'],
  ['instagram', 'Instagram'],
  ['facebook', 'Facebook'],
  ['whatsapp', 'WhatsApp'],
  ['meta', 'Meta ads'],
  ['google', 'Google'],
  ['sheets', 'Sheets'],
];
const SOURCE_NAME = {
  manual: 'Manual', 'walk-in': 'Walk-in', referral: 'Referral', call: 'Call', portal: 'Portal',
  instagram: 'Instagram DM', facebook: 'Facebook', whatsapp: 'WhatsApp', meta: 'Meta lead ad',
  google: 'Google Business', sheets: 'Google Sheet', youtube: 'YouTube', public_site: 'Website',
  webhook: 'Landing page',
};

function ago(value) {
  if (!value) return '—';
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.max(1, Math.round(diff / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/** Sheet leads: show whatever columns the Google Sheet has. Manual leads: core CRM facts. */
function leadFactRows(lead) {
  if (Array.isArray(lead.fields) && lead.fields.length > 0) {
    return lead.fields.map((field) => [field.label, field.value || '—']);
  }
  return [
    ['Looking for', lead.need || '—'],
    ['Budget', lead.budget || '—'],
    ['Phone', lead.phone || '—'],
    ['Email', lead.email || '—'],
    ['Property', lead.propertyName || '—'],
    ['Priority', lead.priority || '—'],
    ['Follow up', lead.followUpAt ? new Date(lead.followUpAt).toLocaleDateString('en-IN') : '—'],
  ];
}

function initials(name = '') {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '•';
}

function timeLabel(value) {
  return new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

export function DeskToday({ first }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/api/summary').then(setData).catch((err) => setError(err.message));
  }, []);
  if (error) return <div className="dpad"><div className="kpi"><b>The workspace did not load.</b><p className="p">{error}</p></div></div>;
  if (!data) return <div className="dpad dgrid"><div className="skel" /><div className="skel" /></div>;
  const total = Object.values(data.byStage).reduce((sum, count) => sum + count, 0);
  const dueCount = data.due?.length || 0;
  const visitCount = data.todayVisits?.length || 0;
  const newCount = data.byStage?.new || 0;
  const wonCount = data.byStage?.won || 0;
  const queue = (data.due?.length ? data.due : data.hottest || []).slice(0, 5);
  const loadPct = Math.min(100, Math.round((total / Math.max(total, 24)) * 100)) || 0;
  return (
    <>
      <div className="dtop coach">
        <div>
          <span className="crumb">Admissions workspace</span>
          <h1>Today</h1>
        </div>
      </div>
      <div className="dpad">
        <div className="hero">
          <div className="hero-main">
            <span className="live-pill"><b />Queue live · {total} open</span>
            <h2>
              {dueCount > 0
                ? <>{dueCount} follow-up{dueCount === 1 ? '' : 's'} due. <span className="o">{first}</span>, start with the top of the queue.</>
                : <>{total} enquiries in play. <span className="o">Nothing overdue</span> right now.</>}
            </h2>
            <div className="strip">
              {[[String(dueCount), 'Due today'], [String(newCount), 'New · unworked'], [String(visitCount), 'Demos / visits today'], [String(wonCount), 'Won']].map(([value, label]) => (
                <div key={label}><b style={{ color: label.startsWith('Due') && Number(value) > 0 ? 'var(--orange)' : '#fff' }}>{value}</b><span>{label}</span></div>
              ))}
            </div>
          </div>
          <div className="myday">
            <div className="row between">
              <span className="m9">Your load</span>
              <span className="m9">{total} active</span>
            </div>
            <div className="meter tall"><i style={{ width: `${Math.max(8, loadPct)}%`, '--c': 'var(--sun-d)' }} /></div>
            <div className="row g16" style={{ marginTop: 4 }}>
              <div><div className="d d20">{data.leads7d}</div><div className="m9">New · 7d</div></div>
              <div><div className="d d20">{data.visits7d}</div><div className="m9">Visits · 7d</div></div>
              <div><div className="d d20">{dueCount}</div><div className="m9">Follow-ups</div></div>
            </div>
            <div style={{ height: 1, background: 'var(--line)', margin: '4px 0' }} />
            <div className="row g8">
              <span style={{ width: 22, height: 22, borderRadius: 7, background: 'var(--violet-t)', color: 'var(--violet-d)', display: 'grid', placeItems: 'center' }}><Glyph n="spark" s={13} /></span>
              <div className="grow">
                <b style={{ fontSize: 12 }}>Morning, {first}</b>
                <div className="p12">Open the queue, then demos and follow-ups.</div>
              </div>
            </div>
          </div>
        </div>

        <div className="panel" style={{ marginBottom: 16 }}>
          <div className="phead">
            <h3>Call queue</h3>
            <span className="tag sky"><i />Sorted by follow-up</span>
            <div className="spacer" />
            <Link className="btnlink" to="/app/enquiries">Open all enquiries →</Link>
          </div>
          {queue.length === 0 ? <div className="coach-empty"><b>Queue is clear</b>New and due enquiries will land here.</div> : null}
          {queue.map((lead, index) => {
            const stage = STAGES.find((item) => item.k === lead.stage);
            return (
              <Link key={lead.id} className="qrow" to={'/app/enquiries/' + lead.id} style={{ textDecoration: 'none', color: 'inherit' }}>
                <Av ini={initials(lead.name)} s={36} i={index} />
                <div>
                  <div className="nm">{lead.name}</div>
                  <div className="sub">{lead.need || lead.budget || lead.sourceDetail || 'Enquiry'}</div>
                </div>
                <div className="hide-sm">{stage ? <span className={'tag ' + STAGE_TAG[stage.c]}><i />{stage.n}</span> : null}</div>
                <div className="hide-sm"><span className="p12">{lead.followUpAt ? new Date(lead.followUpAt).toLocaleDateString('en-IN') : 'Open'}</span></div>
                <div style={{ textAlign: 'right' }}><span className="btn ink sm"><Glyph n="phone" s={13} /> Open</span></div>
              </Link>
            );
          })}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
          <div className="panel">
            <div className="phead"><h3>Demos today</h3><div className="spacer" /><Link className="btnlink" to="/app/demos">See all →</Link></div>
            <div className="pbody stack g10">
              {data.todayVisits.length === 0 ? <p className="p12">Nothing is booked today.</p> : data.todayVisits.slice(0, 4).map((visit) => (
                <div key={visit.id} className="row g10">
                  <div style={{ width: 78 }}><b style={{ fontSize: 13 }}>{timeLabel(visit.startAt)}</b><div className="m9">Live</div></div>
                  <div className="grow"><b style={{ fontSize: 13 }}>{visit.leadName}</b><div className="p12">{visit.propertyName || 'Demo / visit'}</div></div>
                  <span className="tag sun"><i />Booked</span>
                </div>
              ))}
            </div>
          </div>
          <div className="panel">
            <div className="phead"><h3>Follow-ups due</h3><div className="spacer" /><Link className="btnlink" to="/app/follow-ups">Open queue →</Link></div>
            <div className="pbody stack g8">
              {dueCount === 0 ? <p className="p12">No follow-up is due.</p> : data.due.slice(0, 4).map((lead) => (
                <Link key={lead.id} to={'/app/enquiries/' + lead.id} className="row g10" style={{ textDecoration: 'none', color: 'inherit' }}>
                  <span style={{ width: 6, height: 6, borderRadius: 50, background: 'var(--violet)', flex: 'none' }} />
                  <div className="grow"><b style={{ fontSize: 12 }}>{lead.name}</b><div className="p12">{lead.need || 'Follow up'}</div></div>
                  <Glyph n="chev" s={14} />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function DeskLeads({ query, write, onNotice }) {
  const [view, setView] = useState('table');
  const [source, setSource] = useState('');
  const [campaign, setCampaign] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();

  function load(nextPage = page) {
    const params = new URLSearchParams({ page: String(nextPage), pageSize: view === 'board' ? '100' : '25' });
    if (source) params.set('source', source);
    if (campaign) params.set('campaign', campaign);
    if (query) params.set('q', query);
    api('/api/leads?' + params).then(setResult).catch((err) => setError(err.message));
  }
  useEffect(() => { setPage(1); load(1); }, [source, campaign, query, view]);
  useEffect(() => {
    const timer = setInterval(() => {
      const params = new URLSearchParams({ page: String(page), pageSize: view === 'board' ? '100' : '25' });
      if (source) params.set('source', source);
      if (campaign) params.set('campaign', campaign);
      if (query) params.set('q', query);
      api('/api/leads?' + params).then(setResult).catch((err) => setError(err.message));
    }, 8000);
    return () => clearInterval(timer);
  }, [page, source, campaign, query, view]);

  const leads = result?.leads || [];
  const campaigns = result?.campaigns || [];
  return (
    <>
      <div className="dtop coach">
        <div>
          <span className="crumb">Admissions workspace</span>
          <h1>Enquiries</h1>
        </div>
        <div className="seg" style={{ width: 200 }}>
          <button className={view === 'table' ? 'on' : ''} onClick={() => setView('table')}>Table</button>
          <button className={view === 'board' ? 'on' : ''} onClick={() => setView('board')}>Pipeline</button>
        </div>
        <div className="spacer" />
        {write ? <button className="btn pri sm" onClick={() => setAdding(true)}>+ Add enquiry</button> : null}
      </div>
      <div className="dpad">
        <div className="row g6 wrap" style={{ marginBottom: 10 }}>
          {SOURCES.map(([key, label]) => (
            <button
              key={label}
              className={'chip' + (source === key && !campaign ? ' on' : '')}
              onClick={() => { setSource(key); setCampaign(''); }}
            >
              {label}
            </button>
          ))}
        </div>
        {campaigns.length ? (
          <div className="row g6 wrap" style={{ marginBottom: 14 }}>
            <button className={'chip' + (!campaign ? ' on' : '')} onClick={() => setCampaign('')}>All campaigns</button>
            {campaigns.map((name) => (
              <button
                key={name}
                className={'chip' + (campaign === name ? ' on' : '')}
                onClick={() => { setCampaign(name); setSource('sheets'); }}
              >
                {name}
              </button>
            ))}
          </div>
        ) : null}
        {error ? <div className="kpi"><b>{error}</b></div> : null}
        {!result && !error ? <div className="skel" /> : null}
        {result && leads.length === 0 ? <div className="kpi empty">No enquiries match. Add the first one with the orange button.</div> : null}
        {view === 'table' && leads.length > 0 ? (
          <table className="tbl">
            <thead><tr>{['Enquiry', 'Source', 'Campaign', 'Stage', 'Interested in', 'Budget', 'Score', 'Last activity', ''].map((heading) => <th key={heading}>{heading}</th>)}</tr></thead>
            <tbody>
              {leads.map((lead, index) => {
                const stage = STAGES.find((item) => item.k === lead.stage);
                return (
                  <tr key={lead.id} className="click" onClick={() => navigate('/app/enquiries/' + lead.id)}>
                    <td><div className="row g10"><Av ini={initials(lead.name)} s={32} i={index} /><div><b>{lead.name}</b><div className="p12">{lead.need || lead.phone || '—'}</div></div></div></td>
                    <td><div className="row g6"><Pi k={lead.source} s={22} />{SOURCE_NAME[lead.source] || lead.source}</div></td>
                    <td className="p12">{lead.sourceDetail || '—'}</td>
                    <td><span className={'tag ' + STAGE_TAG[stage.c]}><i />{stage.n}</span></td>
                    <td>{lead.propertyName || '—'}</td>
                    <td>{lead.budget || '—'}</td>
                    <td><div className="row g8"><div className="meter" style={{ width: 60 }}><i style={{ width: lead.score + '%', '--c': scoreC(lead.score) }} /></div><b style={{ color: scoreC(lead.score) }}>{lead.score}</b></div></td>
                    <td className="p12">{ago(lead.lastActivityAt)}</td>
                    <td><button className="btn soft xs">Open</button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : null}
        {view === 'board' && result ? (
          <div className="board">
            {STAGES.filter((stage) => stage.k !== 'lost').map((stage) => (
              <div key={stage.k} className="col" style={{ background: 'var(--' + stage.c + '-t)' }}>
                <div className="row between" style={{ padding: '2px 4px 10px' }}><b>{stage.n}</b><span className="m9">{leads.filter((lead) => lead.stage === stage.k).length}</span></div>
                <div className="stack g8">
                  {leads.filter((lead) => lead.stage === stage.k).map((lead) => (
                    <button key={lead.id} className="card" style={{ padding: 12, boxShadow: 'none', textAlign: 'left' }} onClick={() => navigate('/app/enquiries/' + lead.id)}>
                      <div className="row between"><b style={{ fontSize: 13 }}>{lead.name}</b><b style={{ color: scoreC(lead.score) }}>{lead.score}</b></div>
                      <div className="p12">{lead.propertyName || 'No property'} · {lead.budget || '—'}</div>
                      <div className="row g6" style={{ marginTop: 8 }}><Pi k={lead.source} s={18} r={6} /><span className="m9">{ago(lead.lastActivityAt)}</span></div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
        {result && result.total > result.pageSize ? (
          <div className="row g8" style={{ marginTop: 14 }}>
            <button className="btn soft xs" disabled={page <= 1} onClick={() => { setPage(page - 1); load(page - 1); }}>Previous</button>
            <span className="m9">Page {page}</span>
            <button className="btn soft xs" disabled={page * result.pageSize >= result.total} onClick={() => { setPage(page + 1); load(page + 1); }}>Next</button>
          </div>
        ) : null}
      </div>
      {adding ? <LeadForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); onNotice('Lead saved.'); load(1); }} /> : null}
    </>
  );
}

export function DeskLead({ write, onNotice }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [members, setMembers] = useState([]);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(false);

  function load() {
    api('/api/leads/' + id).then(setData).catch((err) => setError(err.message));
  }
  useEffect(() => { load(); api('/api/members').then((rows) => setMembers(rows.members)).catch(() => {}); }, [id]);
  if (error) return <div className="dpad"><div className="kpi"><b>{error}</b></div></div>;
  if (!data) return <div className="dpad"><div className="skel" /></div>;
  const lead = data.lead;
  const stage = STAGES.find((item) => item.k === lead.stage);
  async function patch(body) {
    try {
      await api('/api/leads/' + id, { method: 'PATCH', body });
      load();
    } catch (err) {
      onNotice(err.message);
    }
  }
  return (
    <>
      <div className="dtop">
        <h1>{lead.name}</h1>
        <span className={'tag ' + STAGE_TAG[stage.c]}><i />{stage.n}</span>
        {write ? <button className="btn soft sm" onClick={() => setConfirm(true)}>Archive</button> : null}
      </div>
      <div className="dpad dgrid split" style={{ gridTemplateColumns: '1.1fr .9fr' }}>
        <div className="stack g12">
          <div className="kpi row g12">
            <Av ini={initials(lead.name)} s={56} i={1} k={lead.source} />
            <div><b style={{ fontSize: 18 }}>{lead.name}</b><div className="p12">{SOURCE_NAME[lead.source] || lead.source} · {ago(lead.lastActivityAt)}</div><div className="p12" style={{ color: scoreC(lead.score) }}>{scoreL(lead.score)} · {lead.score}</div></div>
          </div>
          <div className="row g6 wrap">
            {STAGES.map((item) => <button key={item.k} className={'chip' + (lead.stage === item.k ? ' on' : '')} disabled={!write} onClick={() => patch({ stage: item.k })}>{item.n}</button>)}
          </div>
          <div className="list">
            {leadFactRows(lead).map(([label, value], index) => (
              <div key={`${label}-${index}`} className="li"><span className="p12 grow">{label}</span><b style={{ fontSize: 13 }}>{value || '—'}</b></div>
            ))}
          </div>
          <label className="kpi"><b>Assigned to</b>
            <select className="ni" style={{ marginTop: 10 }} disabled={!write} value={lead.ownerUserId || ''} onChange={(event) => patch({ ownerUserId: event.target.value || null })}>
              <option value="">Unassigned</option>
              {members.map((member) => <option key={member.userId} value={member.userId}>{member.name} · {member.role.replace('_', ' ')}</option>)}
            </select>
          </label>
          {write ? (
            <form className="kpi" onSubmit={async (event) => { event.preventDefault(); await api('/api/leads/' + id + '/notes', { method: 'POST', body: { summary: note } }); setNote(''); onNotice('Note saved.'); load(); }}>
              <b>Private note</b>
              <textarea className="ni" style={{ marginTop: 10, height: 88, paddingTop: 10 }} value={note} onChange={(event) => setNote(event.target.value)} required placeholder="What should the team remember?" />
              <button className="btn ink sm" style={{ marginTop: 10 }} type="submit">Save note</button>
            </form>
          ) : null}
        </div>
        <div className="kpi">
          <b>Timeline</b>
          <div className="stack" style={{ marginTop: 12 }}>
            {data.events.length === 0 ? <p className="p12">No activity yet.</p> : data.events.map((event) => (
              <div key={event.id} className="row g10" style={{ padding: '10px 0', borderTop: '1px solid var(--line)', alignItems: 'flex-start' }}>
                <div className="grow"><b style={{ fontSize: 13 }}>{event.summary}</b><div className="m9">{event.type}</div></div>
                <span className="m9">{ago(event.createdAt)}</span>
              </div>
            ))}
          </div>
          {data.visits.length > 0 ? <div style={{ marginTop: 16 }}><b>Visits</b>{data.visits.map((visit) => <div key={visit.id} className="p13" style={{ marginTop: 8 }}>{timeLabel(visit.startAt)} · {visit.status.replace('_', ' ')} · {visit.propertyName || 'No property'}</div>)}</div> : null}
        </div>
      </div>
      {confirm ? (
        <Dialog title={'Archive ' + lead.name + '?'} onClose={() => setConfirm(false)}>
          <p className="p" style={{ marginTop: 8 }}>The enquiry leaves the active list. The history stays in the database.</p>
          <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
            <button className="btn soft sm" onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn pri sm" onClick={async () => { await api('/api/leads/' + id, { method: 'DELETE' }); navigate('/app/enquiries'); }}>Archive</button>
          </div>
        </Dialog>
      ) : null}
    </>
  );
}

function LeadForm({ onClose, onSaved }) {
  const [properties, setProperties] = useState([]);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ name: '', phone: '', email: '', budget: '', need: '', source: 'referral', propertyId: '', ownerUserId: '', priority: 'normal', followUpAt: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api('/api/properties').then((rows) => setProperties(rows.properties)).catch(() => {});
    api('/api/members').then((rows) => setMembers(rows.members)).catch(() => {});
  }, []);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <Dialog title="Add enquiry" onClose={onClose}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
          await api('/api/leads', { method: 'POST', body: { ...form, propertyId: form.propertyId || null, ownerUserId: form.ownerUserId || null, followUpAt: form.followUpAt || null, email: form.email || null } });
          onSaved();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      }}>
        <label className="field"><span>Name</span><input className="ni" value={form.name} onChange={set('name')} required /></label>
        <label className="field"><span>Phone (WhatsApp)</span><input className="ni" value={form.phone} onChange={set('phone')} placeholder="+91" /></label>
        <label className="field"><span>Email</span><input className="ni" type="email" value={form.email} onChange={set('email')} /></label>
        <div className="field"><span>Interested in</span><div className="row g6 wrap">{properties.map((property) => <button type="button" key={property.id} className={'chip' + (form.propertyId === property.id ? ' on' : '')} onClick={() => setForm({ ...form, propertyId: property.id })}>{property.name}</button>)}{properties.length === 0 ? <span className="p12">Add a listing first, or save without one.</span> : null}</div></div>
        <label className="field"><span>Looking for</span><input className="ni" value={form.need} onChange={set('need')} placeholder="3 BHK · Baner" /></label>
        <label className="field"><span>Budget</span><input className="ni" value={form.budget} onChange={set('budget')} /></label>
        <div className="field"><span>Source</span><div className="row g6 wrap">{['walk-in', 'referral', 'call', 'portal', 'instagram', 'whatsapp', 'sheets'].map((key) => <button type="button" key={key} className={'chip' + (form.source === key ? ' on' : '')} onClick={() => setForm({ ...form, source: key })}>{SOURCE_NAME[key]}</button>)}</div></div>
        <label className="field"><span>Assign</span>
          <select className="ni" value={form.ownerUserId} onChange={set('ownerUserId')}><option value="">Me</option>{members.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}</select>
        </label>
        <label className="field"><span>Follow up</span><input className="ni" type="date" value={form.followUpAt} onChange={set('followUpAt')} /></label>
        <div className="list" style={{ marginTop: 14 }}><div className="li"><div className="lt"><b>Let HISYNC say hello</b><span>Replies are off, so no greeting is sent</span></div><Tog on={false} label="Greeting" onClick={() => setError('HISYNC is not sending messages.')} /></div></div>
        {error ? <p className="err">{error}</p> : null}
        <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="btn soft sm" type="button" onClick={onClose}>Cancel</button>
          <button className="btn pri sm" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save enquiry'}</button>
        </div>
      </form>
    </Dialog>
  );
}

export function DeskListings({ write, onNotice }) {
  const [rows, setRows] = useState(null);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  function load() { api('/api/properties').then((data) => setRows(data.properties)).catch((err) => setError(err.message)); }
  useEffect(() => { load(); }, []);
  return (
    <>
      <div className="dtop"><h1>Listings</h1>{write ? <button className="btn pri sm" onClick={() => setEditing({})}>+ Add property</button> : null}</div>
      <div className="dpad dgrid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))' }}>
        {error ? <div className="kpi"><b>{error}</b></div> : null}
        {rows && rows.length === 0 ? <div className="kpi empty">No listings yet. Add the first project.</div> : null}
        {(rows || []).map((property) => (
          <article key={property.id} className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <div style={{ height: 180, background: 'var(--sun-t)', position: 'relative' }}><span className="tag" style={{ position: 'absolute', left: 12, top: 12, background: '#fff' }}>{property.stageLabel || property.status}</span></div>
            <div style={{ padding: 14 }}>
              <div className="row between"><b style={{ fontSize: 16 }}>{property.name}</b><span className="d d20">{property.priceFrom || '—'}</span></div>
              <div className="p12">{property.typeLabel || 'Home'} · {property.location || 'Location not set'}</div>
              <div className="row g6" style={{ marginTop: 12 }}>{write ? <button className="btn soft xs grow" onClick={() => setEditing(property)}>Edit</button> : null}</div>
            </div>
          </article>
        ))}
      </div>
      {editing ? <PropertyForm initial={editing} onClose={() => setEditing(false)} onSaved={() => { setEditing(false); onNotice('Listing saved.'); load(); }} /> : null}
    </>
  );
}

function PropertyForm({ initial, onClose, onSaved }) {
  const [form, setForm] = useState({
    name: initial.name || '', developer: initial.developer || '', location: initial.location || '',
    typeLabel: initial.typeLabel || '', priceFrom: initial.priceFrom || '', possession: initial.possession || '',
    stageLabel: initial.stageLabel || '', status: initial.status || 'draft', sizeRange: initial.sizeRange || '',
  });
  const [error, setError] = useState('');
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  const editing = Boolean(initial.id);
  return (
    <Dialog title={editing ? 'Edit property' : 'Add property'} onClose={onClose}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        try {
          if (editing) await api('/api/properties/' + initial.id, { method: 'PATCH', body: form });
          else await api('/api/properties', { method: 'POST', body: form });
          onSaved();
        } catch (err) {
          setError(err.message);
        }
      }}>
        {[['name', 'Name'], ['location', 'Location'], ['typeLabel', 'Type'], ['priceFrom', 'Price from'], ['developer', 'Developer'], ['possession', 'Possession'], ['stageLabel', 'Status label'], ['sizeRange', 'Size']].map(([key, label]) => (
          <label key={key} className="field"><span>{label}</span><input className="ni" value={form[key]} onChange={set(key)} required={key === 'name'} /></label>
        ))}
        <label className="field"><span>Publish state</span>
          <select className="ni" value={form.status} onChange={set('status')}><option value="draft">Draft</option><option value="live">Live</option><option value="archived">Archived</option></select>
        </label>
        {error ? <p className="err">{error}</p> : null}
        <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="btn soft sm" type="button" onClick={onClose}>Cancel</button>
          <button className="btn pri sm" type="submit">Save property</button>
        </div>
      </form>
    </Dialog>
  );
}

export function DeskCalendar({ write, onNotice }) {
  const [visits, setVisits] = useState([]);
  const [booking, setBooking] = useState(false);
  const [cursor, setCursor] = useState(() => startOfWeek(new Date()));
  useEffect(() => {
    const from = cursor.toISOString();
    const to = new Date(cursor.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    api('/api/visits?from=' + from + '&to=' + to).then((data) => setVisits(data.visits)).catch(() => {});
  }, [cursor, booking]);
  const days = Array.from({ length: 7 }, (_, index) => new Date(cursor.getTime() + index * 24 * 60 * 60 * 1000));
  const hours = [10, 11, 12, 13, 14, 15, 16, 17, 18];
  return (
    <>
      <div className="dtop">
        <h1>Calendar</h1>
        <button className="btn soft sm" onClick={() => setCursor(new Date(cursor.getTime() - 7 * 86400000))}>Previous</button>
        <button className="btn soft sm" onClick={() => setCursor(startOfWeek(new Date()))}>This week</button>
        <button className="btn soft sm" onClick={() => setCursor(new Date(cursor.getTime() + 7 * 86400000))}>Next</button>
        <span className="tag sky"><i />Google Calendar not connected</span>
        {write ? <button className="btn pri sm" onClick={() => setBooking(true)}>Book visit</button> : null}
      </div>
      <div className="dpad">
        <div style={{ background: '#fff', borderRadius: 24, boxShadow: 'var(--sh-hair)', display: 'grid', gridTemplateColumns: '60px repeat(7,1fr)', overflow: 'auto' }}>
          <div />
          {days.map((day) => <div key={day.toISOString()} style={{ padding: 12, fontWeight: 800, fontSize: 13, borderLeft: '1px solid var(--line)' }}>{day.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' })}</div>)}
          {hours.map((hour) => (
            <div key={hour} style={{ display: 'contents' }}>
              <div className="m9" style={{ padding: 8, borderTop: '1px solid var(--line)', height: 56 }}>{hour < 12 ? hour + ' AM' : hour === 12 ? '12 PM' : (hour - 12) + ''}</div>
              {days.map((day) => {
                const match = visits.find((visit) => {
                  const start = new Date(visit.startAt);
                  return start.getDate() === day.getDate() && start.getMonth() === day.getMonth() && start.getHours() === hour && visit.status !== 'cancelled';
                });
                return (
                  <div key={day.toISOString() + hour} style={{ borderTop: '1px solid var(--line)', borderLeft: '1px solid var(--line)', minHeight: 56, padding: 4 }}>
                    {match ? <div style={{ borderRadius: 12, background: 'var(--sun-t)', padding: '6px 8px', fontSize: 11.5, fontWeight: 700, color: 'var(--sun-ink)' }}>{match.leadName}<div className="m9">{match.status.replace('_', ' ')}</div></div> : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      {booking ? <VisitForm onClose={() => setBooking(false)} onSaved={() => { setBooking(false); onNotice('Visit booked.'); }} /> : null}
    </>
  );
}

function startOfWeek(date) {
  const copy = new Date(date);
  const day = copy.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  copy.setDate(copy.getDate() + diff);
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function VisitForm({ onClose, onSaved }) {
  const [leads, setLeads] = useState([]);
  const [properties, setProperties] = useState([]);
  const [form, setForm] = useState({ leadId: '', propertyId: '', startAt: '', type: 'site' });
  const [error, setError] = useState('');
  useEffect(() => {
    api('/api/leads').then((data) => setLeads(data.leads)).catch(() => {});
    api('/api/properties').then((data) => setProperties(data.properties)).catch(() => {});
  }, []);
  return (
    <Dialog title="Book a visit" onClose={onClose}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        try {
          await api('/api/visits', { method: 'POST', body: { ...form, propertyId: form.propertyId || null, startAt: new Date(form.startAt).toISOString() } });
          onSaved();
        } catch (err) {
          setError(err.message);
        }
      }}>
        <label className="field"><span>Lead</span>
          <select className="ni" required value={form.leadId} onChange={(event) => setForm({ ...form, leadId: event.target.value })}>
            <option value="">Choose</option>
            {leads.map((lead) => <option key={lead.id} value={lead.id}>{lead.name}</option>)}
          </select>
        </label>
        <label className="field"><span>Property</span>
          <select className="ni" value={form.propertyId} onChange={(event) => setForm({ ...form, propertyId: event.target.value })}>
            <option value="">Use the lead’s property</option>
            {properties.map((property) => <option key={property.id} value={property.id}>{property.name}</option>)}
          </select>
        </label>
        <label className="field"><span>When</span><input className="ni" type="datetime-local" required value={form.startAt} onChange={(event) => setForm({ ...form, startAt: event.target.value })} /></label>
        <div className="field"><span>Type</span><div className="row g6">{['site', 'video', 'phone'].map((type) => <button type="button" key={type} className={'chip' + (form.type === type ? ' on' : '')} onClick={() => setForm({ ...form, type })}>{type}</button>)}</div></div>
        {error ? <p className="err">{error}</p> : null}
        <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="btn soft sm" type="button" onClick={onClose}>Cancel</button>
          <button className="btn pri sm" type="submit">Confirm visit</button>
        </div>
      </form>
    </Dialog>
  );
}

function PermissionChecklist({ role, value, onChange, allowedSet }) {
  if (role === 'tenant_admin') {
    return (
      <div className="kpi" style={{ marginTop: 10, padding: 12, background: 'var(--wash, #FDFAF4)' }}>
        <b style={{ fontSize: 12.5 }}>Full Admin access</b>
        <div className="p12" style={{ marginTop: 2 }}>Admins automatically have every permission in this company.</div>
      </div>
    );
  }
  const selected = new Set(value || []);
  const toggle = (key) => {
    const next = new Set(selected);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    onChange([...next]);
  };
  const visibleGroups = PERMISSION_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) => !(role === 'counsellor' && item.managerOnly)),
  })).filter((group) => group.items.length);

  return (
    <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto', paddingRight: 4 }}>
      {visibleGroups.map((group) => (
        <div key={group.group} style={{ border: '1px solid rgba(18,18,18,0.08)', borderRadius: 12, padding: 10, background: '#fff' }}>
          <div className="m9" style={{ marginBottom: 8 }}>{group.group}</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            {group.items.map((item) => {
              const disabled = allowedSet ? !allowedSet.has(item.key) : false;
              const checked = !disabled && selected.has(item.key);
              return (
                <label
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 8,
                    cursor: disabled ? 'not-allowed' : 'pointer',
                    opacity: disabled ? 0.45 : 1,
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={disabled}
                    onChange={() => !disabled && toggle(item.key)}
                    style={{ marginTop: 3 }}
                  />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink)' }}>{item.label}</div>
                    <div className="p12" style={{ fontSize: 11 }}>{disabled ? 'Not in manager’s access' : item.desc}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function TeamPanel({ onNotice, membership: membershipProp }) {
  const { user } = useSession();
  const membership = membershipProp || user?.memberships?.[0];
  const isAdmin = membership?.role === 'tenant_admin';
  const isManager = membership?.role === 'manager';
  const myUserId = user?.id;
  const myPerms = new Set(membership?.permissions || []);

  const [members, setMembers] = useState([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: isManager ? 'counsellor' : 'manager',
    managerUserId: isManager ? (myUserId || '') : '',
    permissions: isManager
      ? DEFAULT_COUNSELLOR_PERMISSIONS.filter((perm) => myPerms.has(perm))
      : [...DEFAULT_MANAGER_PERMISSIONS],
  });
  const [editForm, setEditForm] = useState({ role: 'manager', managerUserId: '', permissions: [] });
  const [error, setError] = useState('');

  function load() {
    api('/api/members')
      .then((data) => { setMembers(data.members || []); setError(''); })
      .catch((err) => setError(err.message));
  }
  useEffect(() => { load(); }, []);

  const managers = members.filter((member) => member.role === 'manager');
  const managerByUserId = Object.fromEntries(managers.map((member) => [member.userId, member]));

  function allowedForCounsellor(managerUserId) {
    if (isManager) {
      return new Set(COUNSELLOR_ALLOWED_PERMISSIONS.filter((perm) => myPerms.has(perm)));
    }
    const mgr = managerByUserId[managerUserId];
    if (!mgr) return new Set();
    const mgrSet = new Set(mgr.permissions || []);
    return new Set(COUNSELLOR_ALLOWED_PERMISSIONS.filter((perm) => mgrSet.has(perm)));
  }

  function openAdd() {
    setError('');
    if (isManager) {
      const allowed = allowedForCounsellor(myUserId);
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'counsellor',
        managerUserId: myUserId || '',
        permissions: DEFAULT_COUNSELLOR_PERMISSIONS.filter((perm) => allowed.has(perm)),
      });
    } else {
      setForm({
        name: '',
        email: '',
        password: '',
        role: 'manager',
        managerUserId: managers[0]?.userId || '',
        permissions: [...DEFAULT_MANAGER_PERMISSIONS],
      });
    }
    setOpen(true);
  }

  function openEdit(member) {
    setError('');
    setEditing(member);
    setEditForm({
      role: member.role,
      managerUserId: member.managerUserId || (isManager ? (myUserId || '') : (managers[0]?.userId || '')),
      permissions: Array.isArray(member.permissions) ? [...member.permissions] : [],
    });
  }

  function onAddRoleChange(nextRole) {
    if (nextRole === 'tenant_admin') {
      setForm((prev) => ({ ...prev, role: nextRole, managerUserId: '', permissions: [...ALL_PERMISSIONS] }));
    } else if (nextRole === 'manager') {
      setForm((prev) => ({ ...prev, role: nextRole, managerUserId: '', permissions: [...DEFAULT_MANAGER_PERMISSIONS] }));
    } else {
      const mgrId = isManager ? (myUserId || '') : (form.managerUserId || managers[0]?.userId || '');
      const allowed = allowedForCounsellor(mgrId);
      setForm((prev) => ({
        ...prev,
        role: nextRole,
        managerUserId: mgrId,
        permissions: DEFAULT_COUNSELLOR_PERMISSIONS.filter((perm) => allowed.has(perm)),
      }));
    }
  }

  function onAddManagerChange(nextManagerId) {
    const allowed = allowedForCounsellor(nextManagerId);
    setForm((prev) => ({
      ...prev,
      managerUserId: nextManagerId,
      permissions: prev.permissions.filter((perm) => allowed.has(perm)),
    }));
  }

  function canEditMember(member) {
    if (isAdmin) return true;
    if (isManager && member.role === 'counsellor' && member.managerUserId === myUserId) return true;
    return false;
  }

  const addAllowedSet = form.role === 'counsellor' ? allowedForCounsellor(form.managerUserId) : null;
  const editAllowedSet = editForm.role === 'counsellor' ? allowedForCounsellor(editForm.managerUserId) : null;

  return (
    <div className="kpi">
      <div className="row between" style={{ gap: 8 }}>
        <div>
          <b>{isManager ? 'My team' : 'Team & role access'}</b>
          <div className="p12" style={{ marginTop: 2 }}>
            {isManager
              ? 'Add counsellors to your team and grant them access out of what you have.'
              : 'Admin, Manager, and Counsellor roles. Each counsellor belongs to a manager.'}
          </div>
        </div>
        <button type="button" className="btn ink xs" onClick={openAdd}>
          {isManager ? '+ Add counsellor' : '+ Add person'}
        </button>
      </div>

      <div className="list" style={{ marginTop: 12, boxShadow: 'none' }}>
        {members.map((member) => {
          const teamCount = member.role === 'manager'
            ? members.filter((row) => row.role === 'counsellor' && row.managerUserId === member.userId).length
            : 0;
          const perms = Array.isArray(member.permissions) ? member.permissions : [];
          const seesAll = member.role === 'tenant_admin' || perms.includes('leads.view_all');
          return (
            <div key={member.id} className="li" style={{ alignItems: 'center', gap: 10 }}>
              <Av ini={initials(member.name)} s={34} />
              <div className="lt" style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <b>{member.name}</b>
                  <span className={'tag ' + (member.role === 'tenant_admin' ? 'ink' : member.role === 'manager' ? 'vio' : 'sky')}>
                    {roleLabel(member.role)}
                  </span>
                  {member.role === 'counsellor' && member.managerName ? (
                    <span className="tag sun">Under {member.managerName}</span>
                  ) : null}
                  {member.role === 'manager' ? (
                    <span className="p12">{teamCount} counsellor{teamCount === 1 ? '' : 's'}</span>
                  ) : null}
                </div>
                <span style={{ display: 'block', marginTop: 2 }}>
                  {member.email}
                  {' · '}
                  {member.role === 'tenant_admin'
                    ? 'Full access'
                    : `${perms.length} access · ${seesAll ? 'All leads' : 'Assigned leads only'}`}
                </span>
              </div>
              {canEditMember(member) ? (
                <button type="button" className="btn soft xs" onClick={() => openEdit(member)}>
                  Edit access
                </button>
              ) : null}
            </div>
          );
        })}
        {!members.length ? <div className="p12" style={{ padding: 12 }}>No team members yet.</div> : null}
      </div>

      {error ? <p className="err" style={{ marginTop: 8 }}>{error}</p> : null}

      {open ? (
        <Dialog title={isManager ? 'Add counsellor to your team' : 'Add person'} onClose={() => setOpen(false)}>
          <form onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError('');
            try {
              const payload = {
                name: form.name,
                email: form.email,
                password: form.password || undefined,
                role: isManager ? 'counsellor' : form.role,
                managerUserId: (isManager || form.role === 'counsellor') ? (form.managerUserId || null) : null,
                permissions: form.role === 'tenant_admin' ? undefined : form.permissions,
              };
              await api('/api/members', { method: 'POST', body: payload });
              setOpen(false);
              onNotice(`${roleLabel(payload.role)} added to this workspace.`);
              load();
            } catch (err) {
              setError(err.message);
            } finally {
              setBusy(false);
            }
          }}>
            <label className="field"><span>Name</span><input className="ni" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></label>
            <label className="field"><span>Email</span><input className="ni" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} /></label>
            <label className="field"><span>Password</span><input className="ni" type="password" minLength={10} required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="Minimum 10 characters" /></label>
            {isAdmin ? (
              <label className="field"><span>Role</span>
                <select className="ni" value={form.role} onChange={(event) => onAddRoleChange(event.target.value)}>
                  <option value="tenant_admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="counsellor">Counsellor</option>
                </select>
              </label>
            ) : null}
            {isAdmin && form.role === 'counsellor' ? (
              <label className="field"><span>Assign under Manager</span>
                <select className="ni" required value={form.managerUserId} onChange={(event) => onAddManagerChange(event.target.value)}>
                  <option value="">Choose a manager…</option>
                  {managers.map((mgr) => <option key={mgr.userId} value={mgr.userId}>{mgr.name}</option>)}
                </select>
                {!managers.length ? <div className="p12" style={{ color: 'var(--pink-d)', marginTop: 4 }}>Add a Manager first before adding a Counsellor.</div> : null}
              </label>
            ) : null}
            <PermissionChecklist
              role={isManager ? 'counsellor' : form.role}
              value={form.permissions}
              allowedSet={addAllowedSet}
              onChange={(permissions) => setForm((prev) => ({ ...prev, permissions }))}
            />
            {error ? <p className="err" style={{ marginTop: 8 }}>{error}</p> : null}
            <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn soft sm" type="button" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
              <button className="btn pri sm" type="submit" disabled={busy || (form.role === 'counsellor' && !form.managerUserId)}>
                {busy ? 'Adding…' : 'Add'}
              </button>
            </div>
          </form>
        </Dialog>
      ) : null}

      {editing ? (
        <Dialog title={`Edit access · ${editing.name}`} onClose={() => setEditing(null)}>
          <form onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            setError('');
            try {
              const payload = {
                role: isAdmin ? editForm.role : 'counsellor',
                managerUserId: editForm.role === 'counsellor' ? editForm.managerUserId : null,
                permissions: editForm.role === 'tenant_admin' ? undefined : editForm.permissions,
              };
              await api('/api/members/' + editing.id, { method: 'PATCH', body: payload });
              setEditing(null);
              onNotice('Access updated.');
              load();
            } catch (err) {
              setError(err.message);
            } finally {
              setBusy(false);
            }
          }}>
            {isAdmin ? (
              <label className="field"><span>Role</span>
                <select
                  className="ni"
                  value={editForm.role}
                  onChange={(event) => {
                    const nextRole = event.target.value;
                    if (nextRole === 'counsellor') {
                      const mgrId = editForm.managerUserId || managers.find((m) => m.userId !== editing.userId)?.userId || '';
                      const allowed = allowedForCounsellor(mgrId);
                      setEditForm((prev) => ({
                        ...prev,
                        role: nextRole,
                        managerUserId: mgrId,
                        permissions: prev.permissions.filter((perm) => allowed.has(perm)),
                      }));
                    } else if (nextRole === 'manager') {
                      setEditForm((prev) => ({
                        ...prev,
                        role: nextRole,
                        managerUserId: '',
                        permissions: prev.permissions.length ? prev.permissions : [...DEFAULT_MANAGER_PERMISSIONS],
                      }));
                    } else {
                      setEditForm((prev) => ({ ...prev, role: nextRole, managerUserId: '', permissions: [...ALL_PERMISSIONS] }));
                    }
                  }}
                >
                  <option value="tenant_admin">Admin</option>
                  <option value="manager">Manager</option>
                  <option value="counsellor">Counsellor</option>
                </select>
              </label>
            ) : null}
            {isAdmin && editForm.role === 'counsellor' ? (
              <label className="field"><span>Manager</span>
                <select
                  className="ni"
                  required
                  value={editForm.managerUserId}
                  onChange={(event) => {
                    const nextMgrId = event.target.value;
                    const allowed = allowedForCounsellor(nextMgrId);
                    setEditForm((prev) => ({
                      ...prev,
                      managerUserId: nextMgrId,
                      permissions: prev.permissions.filter((perm) => allowed.has(perm)),
                    }));
                  }}
                >
                  <option value="">Choose a manager…</option>
                  {managers.filter((m) => m.userId !== editing.userId).map((mgr) => (
                    <option key={mgr.userId} value={mgr.userId}>{mgr.name}</option>
                  ))}
                </select>
              </label>
            ) : null}
            {isAdmin && editForm.role === 'manager' ? (
              <div className="p12" style={{ marginTop: 6, color: 'var(--sun-d)', background: 'var(--sun-t)', padding: '8px 10px', borderRadius: 10 }}>
                Removing an access from this manager automatically removes it from all counsellors under them.
              </div>
            ) : null}
            <PermissionChecklist
              role={editForm.role}
              value={editForm.permissions}
              allowedSet={editAllowedSet}
              onChange={(permissions) => setEditForm((prev) => ({ ...prev, permissions }))}
            />
            {error ? <p className="err" style={{ marginTop: 8 }}>{error}</p> : null}
            <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn soft sm" type="button" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
              <button className="btn pri sm" type="submit" disabled={busy || (editForm.role === 'counsellor' && !editForm.managerUserId)}>
                {busy ? 'Saving…' : 'Save access'}
              </button>
            </div>
          </form>
        </Dialog>
      ) : null}
    </div>
  );
}

async function copyText(value) {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    const area = document.createElement('textarea');
    area.value = value;
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch { ok = false; }
    area.remove();
    return ok;
  }
}

/**
 * Landing-page form webhooks: one URL per campaign.
 * The URL is generated on demand (Generate button) and pasted into the
 * landing page form; every submission becomes a lead.
 */
export function WebhookPanel({ onNotice }) {
  const [items, setItems] = useState([]);
  const [other, setOther] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [domainDraft, setDomainDraft] = useState({});

  const load = () => {
    setLoading(true);
    api('/api/campaigns')
      .then((data) => { setItems(data.campaigns || []); setOther(data.otherCampaigns || []); setError(''); })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };
  useEffect(() => { load(); }, []);

  const run = async (label, fn) => {
    setError('');
    setBusy(true);
    try {
      await fn();
      onNotice(label);
      load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const action = (id, body, label, confirmText) => {
    if (confirmText && !window.confirm(confirmText)) return;
    run(label, () => api(`/api/campaigns/${id}`, { method: 'PATCH', body }));
  };

  const generateForExisting = (campaignName) => {
    run('Webhook URL generated. Paste it into your landing page form.', async () => {
      const created = await api('/api/campaigns', { method: 'POST', body: { name: campaignName, generate: true } });
      // One click always ends with a URL, even on an older API build that
      // ignores `generate` and creates the campaign without one.
      if (!created.webhookUrl && created.id) {
        await api(`/api/campaigns/${created.id}`, { method: 'PATCH', body: { regenerate: true } });
      }
    });
  };

  const addDomain = (item) => {
    const value = (domainDraft[item.id] || '').trim();
    if (!value) return;
    action(item.id, { allowedDomains: [...(item.allowedDomains || []), value] }, 'Domain added. Only that landing page can now send leads to this webhook.');
    setDomainDraft((prev) => ({ ...prev, [item.id]: '' }));
  };

  return (
    <div className="card">
      <div className="row between"><b>Landing page webhooks</b><span className="tag">Campaign-wise</span></div>
      <p className="p12" style={{ marginTop: 6 }}>
        One webhook URL per campaign. Paste it into that landing page's form — every submission becomes a lead with the campaign name, and every extra form field is saved on the lead.
      </p>

      {error ? <p className="err" style={{ marginTop: 8 }}>{error}</p> : null}

      <div className="stack g8" style={{ marginTop: 12 }}>
        {loading ? <p className="p12">Loading campaigns…</p> : null}
        {!loading && !items.length && !other.length ? <p className="p12">No campaigns yet. Campaigns with leads from Meta or Sheets will appear here so you can give each one a webhook.</p> : null}
        {items.map((item) => (
          <div key={item.id} className="kpi" style={{ padding: 12 }}>
            <div className="row between">
              <b>{item.name}</b>
              {item.webhookUrl
                ? <Tog on={item.isActive} onClick={() => action(item.id, { isActive: !item.isActive }, item.isActive ? 'Webhook paused.' : 'Webhook live.')} label={item.isActive ? 'Live' : 'Paused'} />
                : <span className="tag">No URL yet</span>}
            </div>

            {!item.webhookUrl ? (
              <div className="row g8" style={{ marginTop: 10, alignItems: 'center' }}>
                <span className="p12 grow">Click Generate to create this campaign's webhook URL, then paste it into the landing page form.</span>
                <button className="btn soft sm" type="button" disabled={busy} onClick={() => run('Webhook deleted.', async () => { await api(`/api/campaigns/${item.id}`, { method: 'DELETE' }); })}>
                  Delete
                </button>
                <button
                  className="btn pri sm"
                  type="button"
                  disabled={busy}
                  onClick={() => action(item.id, { regenerate: true }, 'Webhook URL generated. Paste it into your landing page form.')}
                >
                  Generate
                </button>
              </div>
            ) : (
              <>
                <div className="row g8" style={{ marginTop: 8, alignItems: 'center' }}>
                  <code className="grow" style={{ fontSize: 11, wordBreak: 'break-all', background: 'var(--soft)', padding: '6px 8px', borderRadius: 8 }}>{item.webhookUrl}</code>
                  <button
                    className="btn soft sm"
                    type="button"
                    disabled={busy}
                    onClick={async () => { const ok = await copyText(item.webhookUrl); onNotice(ok ? 'Webhook URL copied.' : 'Copy failed — select the URL manually.'); }}
                  >
                    Copy
                  </button>
                </div>
                <div className="row g8" style={{ marginTop: 8 }}>
                  <button className="btn soft sm" type="button" disabled={busy} onClick={() => action(item.id, { regenerate: true }, 'New webhook URL generated. The old one stops working.', 'Generate a new URL? The old URL stops working immediately.')}>
                    Regenerate URL
                  </button>
                  <button className="btn soft sm" type="button" disabled={busy} onClick={() => run('Webhook deleted.', async () => { await api(`/api/campaigns/${item.id}`, { method: 'DELETE' }); })}>
                    Delete
                  </button>
                  {item.lastReceivedAt ? <span className="p12">Last lead {new Date(item.lastReceivedAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span> : null}
                </div>
                <div style={{ marginTop: 10 }}>
                  <div className="m9" style={{ marginBottom: 6 }}>Allowed domains</div>
                  {(item.allowedDomains || []).length ? (
                    <div className="row g8 wrap">
                      {item.allowedDomains.map((domain) => (
                        <span key={domain} className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 8px' }}>
                          {domain}
                          <button
                            type="button"
                            aria-label={`Remove ${domain}`}
                            disabled={busy}
                            onClick={() => action(item.id, { allowedDomains: (item.allowedDomains || []).filter((d) => d !== domain) }, 'Domain removed.')}
                            style={{ border: 0, background: 'transparent', cursor: 'pointer', fontSize: 12, lineHeight: 1 }}
                          >
                            ×
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="p12" style={{ color: 'var(--warn, #b45309)' }}>Blocked until you add a landing page domain. Add your domain below to start receiving leads.</p>
                  )}
                  <div className="row g8" style={{ marginTop: 8 }}>
                    <input
                      className="inp"
                      value={domainDraft[item.id] || ''}
                      onChange={(e) => setDomainDraft((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addDomain(item); } }}
                      placeholder="e.g. example.com"
                      style={{ flex: 1, minWidth: 0 }}
                    />
                    <button className="btn soft sm" type="button" disabled={busy || !(domainDraft[item.id] || '').trim()} onClick={() => addDomain(item)}>
                      Add domain
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        ))}

        {!loading && other.length ? (
          <div style={{ marginTop: 16 }}>
            <b style={{ fontSize: 13 }}>Campaigns with leads — no webhook yet</b>
            <p className="p12" style={{ marginTop: 4 }}>
              These campaign names already have leads from Meta or Sheets. Generate a webhook so their landing page can send new leads directly.
            </p>
            <div className="stack g8" style={{ marginTop: 8 }}>
              {other.map((item) => (
                <div key={item.name} className="kpi" style={{ padding: 12 }}>
                  <div className="row between" style={{ alignItems: 'center' }}>
                    <div className="grow">
                      <b>{item.name}</b>
                      <div className="p12">{item.leadCount} lead{item.leadCount === 1 ? '' : 's'} so far</div>
                    </div>
                    <button
                      className="btn pri sm"
                      type="button"
                      disabled={busy}
                      onClick={() => generateForExisting(item.name)}
                    >
                      Generate webhook
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
