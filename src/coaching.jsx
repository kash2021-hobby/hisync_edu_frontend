import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CORE_SCRIPT_PLACEHOLDERS, DEFAULT_SCRIPT_STEPS, DEFAULT_SCRIPT_TITLE } from './shared/index.js';
import { api } from './api.js';
import { TeamPanel } from './crm.jsx';
import { Av, Dialog, Glyph, Tog } from './ui.jsx';

function initials(name = '') {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '•';
}

function PageShell({ crumb, title, children, actions }) {
  return (
    <>
      <div className="dtop coach">
        <div>
          <span className="crumb">{crumb}</span>
          <h1>{title}</h1>
        </div>
        <div className="spacer" />
        {actions}
      </div>
      <div className="dpad">{children}</div>
    </>
  );
}

function useLeads(params = '') {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    setLoading(true);
    api('/api/leads?' + params).then((data) => {
      setLeads(data.leads || []);
      setError('');
    }).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [params]);
  return { leads, loading, error };
}

export function DeskFollowups({ onNotice }) {
  const [tab, setTab] = useState('due');
  const { leads, loading, error } = useLeads('pageSize=100');
  const navigate = useNavigate();
  const now = Date.now();
  const scheduled = leads
    .filter((lead) => lead.followUpAt)
    .sort((a, b) => new Date(a.followUpAt) - new Date(b.followUpAt));
  const due = scheduled.filter((lead) => new Date(lead.followUpAt).getTime() <= now);
  const upcoming = scheduled.filter((lead) => new Date(lead.followUpAt).getTime() > now);
  const fresh = leads.filter((lead) => lead.stage === 'new');
  const buckets = {
    due: { label: 'Due now', rows: due },
    upcoming: { label: 'Upcoming', rows: upcoming },
    new: { label: 'New · untouched', rows: fresh },
  };
  const list = buckets[tab].rows;

  return (
    <PageShell crumb="Admissions workspace" title="Follow-ups">
      <div className="row g8 wrap" style={{ marginBottom: 16 }}>
        {Object.entries(buckets).map(([key, bucket]) => (
          <button key={key} type="button" className={'pill' + (tab === key ? ' on' : '')} onClick={() => setTab(key)}>
            {bucket.label}<span className="c">{bucket.rows.length}</span>
          </button>
        ))}
        <div className="grow" />
        <span className="m9">Notes from the enquiry rail show here</span>
      </div>
      {error ? <div className="kpi"><b>{error}</b></div> : null}
      {loading ? <div className="skel" /> : null}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 300px', gap: 16, alignItems: 'start' }}>
        <div className="stack g12">
          {!loading && list.length === 0 ? (
            <div className="panel"><div className="coach-empty"><b>You’re all caught up</b>No follow-ups in this bucket.</div></div>
          ) : null}
          {list.map((lead) => (
            <div key={lead.id} className="panel">
              <div className="phead">
                <Av ini={initials(lead.name)} s={28} />
                <div className="grow">
                  <h3>{lead.name}</h3>
                  <div className="p12">
                    {lead.followUpAt
                      ? new Date(lead.followUpAt).toLocaleString('en-IN')
                      : (lead.need || lead.sourceDetail || lead.source)}
                    {lead.ownerName ? ` · ${lead.ownerName}` : ''}
                  </div>
                </div>
                <span className={'tag ' + (lead.followUpAt && new Date(lead.followUpAt).getTime() <= now ? 'or' : 'vio')}>
                  <i />{lead.followUpAt && new Date(lead.followUpAt).getTime() <= now ? 'Due' : 'Scheduled'}
                </span>
              </div>
              <div className="pbody">
                <div style={{ background: 'var(--mint-t)', borderRadius: 10, padding: 12, fontSize: 13, lineHeight: 1.55 }}>
                  {lead.followUpNote || `No follow-up note yet for ${lead.name.split(' ')[0]}.`}
                </div>
                <div className="row g8" style={{ marginTop: 12 }}>
                  <button type="button" className="btn pri sm" onClick={() => navigate('/app/enquiries/' + lead.id)}>Open enquiry</button>
                  <button type="button" className="btn soft sm" onClick={() => onNotice(lead.ownerName ? `Assigned to ${lead.ownerName}` : 'No assignee on this enquiry.')}>
                    {lead.ownerName || 'Unassigned'}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
        <div className="panel">
          <div className="phead"><h3>How follow-ups work</h3></div>
          <div className="pbody stack g12">
            <div className="p12">Set date, time and a note on the enquiry. The assigned counsellor gets a notification.</div>
            <div className="p12">Due now = time has passed. Upcoming = still ahead.</div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

export function DeskDemos({ onNotice }) {
  const { leads, loading, error } = useLeads('pageSize=50');
  const navigate = useNavigate();
  const demos = leads.filter((lead) => ['visit', 'visited'].includes(lead.stage));
  return (
    <PageShell
      crumb="Admissions workspace"
      title="Demo classes"
      actions={<button type="button" className="btn pri sm" onClick={() => onNotice('Demo booking will use visits once wired.')}>+ Schedule demo</button>}
    >
      {error ? <div className="kpi"><b>{error}</b></div> : null}
      <div className="panel">
        <div className="phead">
          <h3>Upcoming & recent</h3>
          <div className="spacer" />
          <span className="m9">{demos.length} enquiries in visit stages</span>
        </div>
        {loading ? <div className="pbody"><div className="skel" /></div> : null}
        {!loading && demos.length === 0 ? <div className="coach-empty"><b>No demos yet</b>Move an enquiry to Visit booked to track demo classes here.</div> : null}
        {demos.map((lead) => (
          <button key={lead.id} type="button" className="qrow" onClick={() => navigate('/app/enquiries/' + lead.id)}>
            <Av ini={initials(lead.name)} s={36} />
            <div>
              <div className="nm">{lead.name}</div>
              <div className="sub">{lead.need || lead.sourceDetail || 'Demo'} · {lead.stage}</div>
            </div>
            <div className="hide-sm"><span className={'tag ' + (lead.stage === 'visited' ? 'mint' : 'sun')}><i />{lead.stage === 'visited' ? 'Attended' : 'Booked'}</span></div>
            <div className="hide-sm p12">{lead.followUpAt ? new Date(lead.followUpAt).toLocaleDateString('en-IN') : '—'}</div>
            <div style={{ textAlign: 'right' }}><span className="btn soft sm">Open</span></div>
          </button>
        ))}
      </div>
    </PageShell>
  );
}

export function DeskFees({ onNotice }) {
  const { leads, loading, error } = useLeads('pageSize=50');
  const navigate = useNavigate();
  const fee = leads.filter((lead) => ['negotiation', 'won', 'visited'].includes(lead.stage));
  return (
    <PageShell crumb="Admissions workspace" title="Fees & enrolment">
      {error ? <div className="kpi"><b>{error}</b></div> : null}
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 16 }}>
        <div className="panel">
          <div className="phead"><h3>In the fee pipeline</h3><div className="spacer" /><span className="m9">{fee.length}</span></div>
          {loading ? <div className="pbody"><div className="skel" /></div> : null}
          {!loading && fee.length === 0 ? <div className="coach-empty"><b>Nothing in fees yet</b>Negotiation and won enquiries show up here.</div> : null}
          {fee.map((lead) => (
            <button key={lead.id} type="button" className="qrow" onClick={() => navigate('/app/enquiries/' + lead.id)}>
              <Av ini={initials(lead.name)} s={36} />
              <div>
                <div className="nm">{lead.name}</div>
                <div className="sub">{lead.budget || 'Fee plan pending'} · {lead.stage}</div>
              </div>
              <div className="hide-sm"><span className="tag pink"><i />{lead.stage}</span></div>
              <div className="hide-sm p12">{lead.priority}</div>
              <div style={{ textAlign: 'right' }}><span className="btn soft sm">Open</span></div>
            </button>
          ))}
        </div>
        <div className="stack g12">
          <div className="kpi" style={{ background: 'var(--ink)', color: '#fff' }}>
            <div className="m9" style={{ color: 'var(--muted-inv)' }}>Collected · workspace</div>
            <div className="v" style={{ color: '#fff' }}>{leads.filter((lead) => lead.stage === 'won').length}</div>
            <div className="s" style={{ color: 'var(--muted-inv)' }}>Won enquiries. Fee plans are not billed in HISYNC yet.</div>
          </div>
          <div className="panel">
            <div className="phead"><h3>Approvals</h3></div>
            <div className="pbody">
              <p className="p12">Discount and EMI approvals from the coaching handoff land here. Save fee plans when Fields & rules is connected.</p>
              <button type="button" className="btn white sm" style={{ marginTop: 10 }} onClick={() => onNotice('Fee approvals are UI-only for now.')}>Review requests</button>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

export function DeskPool({ write, onNotice, membership }) {
  const isAdmin = membership?.role === 'tenant_admin';
  const [filter, setFilter] = useState('unassigned'); // 'unassigned' or a managerUserId (admin) / ownerUserId (manager)
  const [q, setQ] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const pageSize = 100;
  const [tick, setTick] = useState(0);
  const [leads, setLeads] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [members, setMembers] = useState([]);
  const [selected, setSelected] = useState([]);
  const [bulkTarget, setBulkTarget] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api('/api/members').then((data) => setMembers(data.members || [])).catch(() => {});
  }, []);

  // Debounce search so typing does not fire a heavy /api/leads request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [filter, debouncedQ, dateFrom, dateTo]);

  useEffect(() => {
    let stop = false;
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      pageSize: String(pageSize),
      excludeLost: '1',
    });
    if (filter === 'unassigned') {
      if (isAdmin) params.set('managerUserId', 'none');
      else params.set('unassigned', '1');
    } else if (filter === 'my_pool') {
      // Manager's own pool: all leads assigned by Admin to this Manager (including those assigned to their counsellors).
      const myMgr = members.find((member) => member.role === 'manager');
      if (myMgr?.userId) params.set('managerUserId', myMgr.userId);
    } else if (filter) {
      if (isAdmin) params.set('managerUserId', filter);
      else params.set('ownerUserId', filter);
    }
    if (debouncedQ) params.set('q', debouncedQ);
    if (dateFrom) params.set('dateFrom', dateFrom);
    if (dateTo) params.set('dateTo', dateTo);
    api('/api/leads?' + params)
      .then((data) => {
        if (!stop) {
          setLeads(data.leads || []);
          setTotal(Number(data.total) || 0);
          setSelected([]);
          setError('');
        }
      })
      .catch((err) => { if (!stop) setError(err.message); })
      .finally(() => { if (!stop) setLoading(false); });
    return () => { stop = true; };
  }, [filter, debouncedQ, dateFrom, dateTo, page, tick, isAdmin, members]);

  const managers = members.filter((member) => member.role === 'manager');
  const counsellors = members.filter((member) => member.role === 'counsellor');
  const selfManager = !isAdmin ? managers[0] : null;
  const assignableTargets = isAdmin ? managers : members;
  const allSelected = leads.length > 0 && selected.length === leads.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const hasFilters = Boolean(q.trim() || dateFrom || dateTo);

  function toggleOne(id) {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function toggleAll() {
    setSelected(allSelected ? [] : leads.map((lead) => lead.id));
  }

  async function bulkAssign() {
    if (!write) return onNotice('You need assign access.');
    if (!selected.length) return onNotice('Select at least one enquiry.');
    if (!bulkTarget) return onNotice(isAdmin ? 'Choose a Manager first.' : 'Choose a team member first.');
    setBusy(true);
    try {
      const body = isAdmin
        ? { leadIds: selected, managerUserId: bulkTarget }
        : { leadIds: selected, ownerUserId: bulkTarget };
      const res = await api('/api/leads/bulk-assign', { method: 'POST', body });
      onNotice(`Assigned ${res.updated || selected.length} enquir${(res.updated || selected.length) === 1 ? 'y' : 'ies'}.`);
      setSelected([]);
      setBulkTarget('');
      setTick((n) => n + 1);
    } catch (err) {
      onNotice(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function assignSingle(leadId, targetUserId) {
    if (!write) return onNotice('You need assign access.');
    try {
      const body = isAdmin ? { managerUserId: targetUserId } : { ownerUserId: targetUserId };
      await api('/api/leads/' + leadId, { method: 'PATCH', body });
      onNotice('Enquiry assigned.');
      setTick((n) => n + 1);
    } catch (err) {
      onNotice(err.message);
    }
  }

  async function reassignSingle(leadId) {
    if (!write) return onNotice('You need assign access.');
    try {
      // Admin: clear both manager and counsellor. Manager: clear only the counsellor,
      // the lead stays in their own manager pool.
      const body = isAdmin
        ? { managerUserId: null, ownerUserId: null }
        : { ownerUserId: null };
      await api('/api/leads/' + leadId, { method: 'PATCH', body });
      onNotice(isAdmin ? 'Lead unassigned from manager and counsellor.' : 'Lead unassigned from counsellor.');
      setTick((n) => n + 1);
    } catch (err) {
      onNotice(err.message);
    }
  }

  return (
    <PageShell crumb={isAdmin ? 'Admin · Lead distribution' : 'Manager · Team pool'} title="Lead pool">
      {error ? <div className="kpi"><b>{error}</b></div> : null}
      <div className="panel">
        <div className="phead" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <h3>{isAdmin ? 'Assign leads to Managers' : 'Assign leads to your Counsellors'}</h3>
            <div className="row g6" style={{ flexWrap: 'wrap' }}>
              <button type="button" className={'chip' + (filter === 'unassigned' ? ' on' : '')} onClick={() => setFilter('unassigned')}>
                Unassigned{filter === 'unassigned' ? ` (${total})` : ''}
              </button>
              {isAdmin ? managers.map((member) => (
                <button
                  key={member.userId}
                  type="button"
                  className={'chip' + (filter === member.userId ? ' on' : '')}
                  onClick={() => setFilter(member.userId)}
                >
                  {member.name}{filter === member.userId ? ` (${total})` : ''}
                </button>
              )) : selfManager ? (
                <button
                  type="button"
                  className={'chip' + (filter === 'my_pool' ? ' on' : '')}
                  onClick={() => setFilter('my_pool')}
                >
                  {selfManager.name}{filter === 'my_pool' ? ` (${total})` : ''}
                </button>
              ) : null}
            </div>
            <div className="spacer" />
            <Link className="btnlink" to="/app/enquiries">Open enquiries →</Link>
          </div>
          {!isAdmin && counsellors.length > 0 ? (
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 6, paddingTop: 4, borderTop: '1px solid rgba(18,18,18,0.06)' }}>
              <span className="m9" style={{ marginRight: 4 }}>Counsellors</span>
              {counsellors.map((member) => (
                <button
                  key={member.userId}
                  type="button"
                  className={'chip' + (filter === member.userId ? ' on' : '')}
                  onClick={() => setFilter(member.userId)}
                >
                  {member.name}{filter === member.userId ? ` (${total})` : ''}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderBottom: '1px solid rgba(18,18,18,0.08)', flexWrap: 'wrap' }}>
          <div className="enq-search" style={{ flex: '1 1 220px', maxWidth: 320 }}>
            <Glyph n="search" s={13} />
            <input
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Search name, phone, campaign or ID"
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <span className="m9">From</span>
            <input
              className="ni"
              type="date"
              value={dateFrom}
              onChange={(event) => setDateFrom(event.target.value)}
              style={{ height: 34, fontSize: 12, width: 145 }}
            />
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
            <span className="m9">To</span>
            <input
              className="ni"
              type="date"
              value={dateTo}
              onChange={(event) => setDateTo(event.target.value)}
              style={{ height: 34, fontSize: 12, width: 145 }}
            />
          </label>
          {hasFilters ? (
            <button
              type="button"
              className="btn soft sm"
              onClick={() => { setQ(''); setDateFrom(''); setDateTo(''); }}
            >
              Clear
            </button>
          ) : null}
          <div style={{ flex: 1 }} />
          <span className="m9">{total > 0 ? `${from}–${to} of ${total}` : '0 enquiries'}</span>
        </div>

        {leads.length > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', borderBottom: '1px solid rgba(18,18,18,0.08)', background: 'var(--wash, #FDFAF4)', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer', fontSize: 12.5, fontWeight: 700 }}>
              <input type="checkbox" checked={allSelected} onChange={toggleAll} />
              Select this page ({selected.length}/{leads.length})
            </label>
            <div style={{ flex: 1 }} />
            <select
              className="ni"
              style={{ height: 34, fontSize: 12.5, width: 220 }}
              value={bulkTarget}
              onChange={(event) => setBulkTarget(event.target.value)}
            >
              <option value="">{isAdmin ? 'Bulk assign to Manager…' : 'Bulk assign to Counsellor…'}</option>
              {assignableTargets.map((member) => (
                <option key={member.userId} value={member.userId}>{member.name}</option>
              ))}
            </select>
            <button
              type="button"
              className="btn pri sm"
              disabled={busy || !selected.length || !bulkTarget}
              onClick={bulkAssign}
            >
              {busy ? 'Assigning…' : `Assign ${selected.length || ''}`.trim()}
            </button>
          </div>
        ) : null}

        {loading ? <div className="pbody"><div className="skel" /></div> : null}
        {!loading && leads.length === 0 ? (
          <div className="coach-empty">
            <b>Pool is clear</b>
            {hasFilters
              ? 'No enquiries match your search or date filter.'
              : filter === 'unassigned'
                ? (isAdmin ? 'No unassigned enquiries right now.' : 'No unassigned enquiries in your manager pool right now.')
                : 'No enquiries in this section right now.'}
          </div>
        ) : null}

        {leads.map((lead) => {
          const checked = selected.includes(lead.id);
          return (
            <div key={lead.id} className="qrow" style={{ cursor: 'default', gridTemplateColumns: '28px 36px 1fr auto auto auto' }}>
              <input type="checkbox" checked={checked} onChange={() => toggleOne(lead.id)} />
              <Av ini={initials(lead.name)} s={36} />
              <div style={{ minWidth: 0 }}>
                <div className="nm">{lead.name}</div>
                <div className="sub">
                  {lead.sourceDetail || lead.source} · {lead.phone || lead.need || '—'}
                  {lead.createdAt ? ` · ${new Date(lead.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : ''}
                </div>
              </div>
              <div className="hide-sm" style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                {lead.managerName ? <span className="tag vio">Mgr: {lead.managerName}</span> : <span className="tag sun">No manager</span>}
              </div>
              <div className="hide-sm">
                {lead.ownerName ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <span
                      className="tag sky"
                      style={{ height: 32, padding: '0 12px', fontSize: 12, fontWeight: 700, display: 'inline-flex', alignItems: 'center' }}
                    >
                      {lead.ownerName}
                    </span>
                    <button
                      type="button"
                      className="btn soft sm"
                      style={{ height: 32 }}
                      title={isAdmin ? 'Unassign manager and counsellor to reassign' : 'Unassign counsellor to reassign another'}
                      onClick={() => reassignSingle(lead.id)}
                    >
                      Reassign
                    </button>
                  </div>
                ) : (
                  <select
                    className="ni"
                    style={{ height: 32, fontSize: 12 }}
                    value={isAdmin ? (lead.managerUserId || '') : ''}
                    onChange={(event) => { if (event.target.value) assignSingle(lead.id, event.target.value); }}
                  >
                    <option value="">{isAdmin ? 'Assign manager…' : 'Assign counsellor…'}</option>
                    {assignableTargets.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
                  </select>
                )}
              </div>
              <div style={{ textAlign: 'right' }}>
                <button type="button" className="btn soft sm" onClick={() => navigate('/app/enquiries/' + lead.id)}>Open</button>
              </div>
            </div>
          );
        })}

        {total > pageSize ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '12px 14px', borderTop: '1px solid rgba(18,18,18,0.08)' }}>
            <button
              type="button"
              className="btn soft sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((n) => Math.max(1, n - 1))}
            >
              ← Prev 100
            </button>
            <span className="m9">Page {page} of {pageCount} · Showing {from}–{to} of {total}</span>
            <button
              type="button"
              className="btn soft sm"
              disabled={page >= pageCount || loading}
              onClick={() => setPage((n) => Math.min(pageCount, n + 1))}
            >
              Next 100 →
            </button>
          </div>
        ) : null}
      </div>
    </PageShell>
  );
}

export function DeskTeam({ onNotice, membership }) {
  return (
    <PageShell crumb="Team & access" title="Team & role access">
      <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.8fr', gap: 16 }}>
        <TeamPanel onNotice={onNotice} membership={membership} />
        <div className="panel">
          <div className="phead"><h3>How access works</h3></div>
          <div className="pbody stack g12">
            <div>
              <b style={{ fontSize: 13 }}>Admin</b>
              <p className="p12" style={{ marginTop: 3 }}>Full company access. Adds Managers and Counsellors, sets per-manager access, and bulk-assigns leads to Managers.</p>
            </div>
            <div>
              <b style={{ fontSize: 13 }}>Manager</b>
              <p className="p12" style={{ marginTop: 3 }}>Uses only the access granted by Admin. Can add Counsellors to their own team with a subset of their own access, and assign their leads to their Counsellors.</p>
            </div>
            <div>
              <b style={{ fontSize: 13 }}>Counsellor</b>
              <p className="p12" style={{ marginTop: 3 }}>Always belongs to a Manager. Sees only leads assigned to them unless “See all company leads” is enabled.</p>
            </div>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

export function DeskCourses({ onNotice }) {
  const [courses, setCourses] = useState([]);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: '', mode: 'Classroom', feeLabel: '', seats: '40', batchName: '', batchTiming: '' });
  const [busy, setBusy] = useState(false);

  function load() {
    return api('/api/courses')
      .then((data) => { setCourses(data.courses || []); setError(''); })
      .catch((err) => setError(err.message));
  }

  useEffect(() => { load(); }, []);

  async function saveCourse(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/api/courses', {
        method: 'POST',
        body: {
          name: form.name.trim(),
          mode: form.mode,
          feeLabel: form.feeLabel.trim() || null,
          seats: Number(form.seats) || 0,
          batches: [{ name: form.batchName.trim(), timing: form.batchTiming.trim() || null }],
        },
      });
      setAdding(false);
      setForm({ name: '', mode: 'Classroom', feeLabel: '', seats: '40', batchName: '', batchTiming: '' });
      onNotice('Course saved. Demo booking can use these batches.');
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteCourse(course) {
    setError('');
    try {
      await api(`/api/courses/${course.id}`, { method: 'DELETE' });
      onNotice(`Course ${course.name} removed.`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <PageShell
      crumb="Configure"
      title="Courses & batches"
      actions={<button type="button" className="btn pri sm" onClick={() => setAdding(true)}>+ Add course</button>}
    >
      {error ? <div className="kpi"><b>{error}</b></div> : null}
      <div className="dgrid" style={{ gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))' }}>
        {courses.map((course) => (
          <article key={course.id} className="panel">
            <div className="pbody">
              <span className="tag sky"><i />{course.mode}</span>
              <h3 style={{ marginTop: 10, fontSize: 16 }}>{course.name}</h3>
              <div className="row g16" style={{ marginTop: 14 }}>
                <div><div className="d d20">{course.seats}</div><div className="m9">Seats</div></div>
                <div><div className="d d20">{course.feeLabel || '—'}</div><div className="m9">Fee</div></div>
              </div>
              <div style={{ marginTop: 14 }}>
                <div className="m9" style={{ marginBottom: 6 }}>Batches</div>
                {(course.batches || []).map((batch) => (
                  <div key={batch.id} className="p12" style={{ padding: '6px 0', borderTop: '1px solid var(--line)' }}>
                    <b style={{ fontSize: 12.5 }}>{batch.name}</b>
                    {batch.timing ? <div className="p12">{batch.timing}</div> : null}
                  </div>
                ))}
                {!(course.batches || []).length ? <div className="p12">No batches yet.</div> : null}
              </div>
              <button type="button" className="btnlink" style={{ marginTop: 12 }} onClick={() => deleteCourse(course)}>Delete course</button>
            </div>
          </article>
        ))}
      </div>
      {!courses.length ? <div className="coach-empty"><b>No courses yet</b>Add a course with at least one batch. Demo booking pulls from this list.</div> : null}
      {adding ? (
        <Dialog title="Add course" onClose={() => setAdding(false)}>
          <form onSubmit={saveCourse}>
            <label className="field"><span>Course name</span><input className="ni" required value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="JEE Main · evening" /></label>
            <label className="field"><span>Mode</span>
              <select className="ni" value={form.mode} onChange={(event) => setForm({ ...form, mode: event.target.value })}>
                {['Classroom', 'Online', 'Hybrid', 'Live online', 'Recorded'].map((mode) => <option key={mode} value={mode}>{mode}</option>)}
              </select>
            </label>
            <div className="row g8">
              <label className="field grow"><span>Fee label</span><input className="ni" value={form.feeLabel} onChange={(event) => setForm({ ...form, feeLabel: event.target.value })} placeholder="₹48,000" /></label>
              <label className="field" style={{ width: 110 }}><span>Seats</span><input className="ni" inputMode="numeric" value={form.seats} onChange={(event) => setForm({ ...form, seats: event.target.value.replace(/[^\d]/g, '') })} /></label>
            </div>
            <label className="field"><span>First batch name</span><input className="ni" required value={form.batchName} onChange={(event) => setForm({ ...form, batchName: event.target.value })} placeholder="Dec 2026 · evenings" /></label>
            <label className="field"><span>Batch timing</span><input className="ni" value={form.batchTiming} onChange={(event) => setForm({ ...form, batchTiming: event.target.value })} placeholder="6–9 pm" /></label>
            <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
              <button className="btn soft sm" type="button" onClick={() => setAdding(false)} disabled={busy}>Cancel</button>
              <button className="btn pri sm" type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save course'}</button>
            </div>
          </form>
        </Dialog>
      ) : null}
    </PageShell>
  );
}

export function DeskFields({ onNotice }) {
  const [rules, setRules] = useState([
    { k: 'class', n: 'Class / grade', on: true },
    { k: 'exam', n: 'Target exam', on: true },
    { k: 'board', n: 'Board', on: true },
    { k: 'budget', n: 'Budget', on: true },
    { k: 'payer', n: 'Fee payer', on: false },
    { k: 'weak', n: 'Weak areas', on: false },
  ]);
  return (
    <PageShell crumb="Configure" title="Fields & rules">
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16 }}>
        <div className="panel">
          <div className="phead"><h3>Enquiry fields</h3><div className="spacer" /><span className="m9">Sheet columns already sync dynamically</span></div>
          <div className="list" style={{ boxShadow: 'none', borderRadius: 0 }}>
            {rules.map((rule) => (
              <div key={rule.k} className="li">
                <div className="lt"><b>{rule.n}</b><span>{rule.k}</span></div>
                <Tog on={rule.on} label={rule.n} onClick={() => setRules((rows) => rows.map((row) => (row.k === rule.k ? { ...row, on: !row.on } : row)))} />
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="phead"><h3>Assignment rules</h3></div>
          <div className="pbody stack g10">
            <p className="p12">SLA, counsellor cap, and exam speciality rules from the handoff. Saving here is preview-only until the rules API ships.</p>
            <button type="button" className="btn ink sm" onClick={() => onNotice('Field rules saved in this session only.')}>Save preview</button>
          </div>
        </div>
      </div>
    </PageShell>
  );
}

export function DeskCallScripts({ write, onNotice }) {
  const [scripts, setScripts] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [placeholders, setPlaceholders] = useState([]);
  const [campaign, setCampaign] = useState('');
  const [title, setTitle] = useState(DEFAULT_SCRIPT_TITLE);
  const [steps, setSteps] = useState(() => DEFAULT_SCRIPT_STEPS.map((step) => ({ ...step })));
  const [scriptId, setScriptId] = useState(null);
  const [focusStep, setFocusStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  function loadList() {
    return api('/api/call-scripts').then((data) => {
      setScripts(data.scripts || []);
      setCampaigns(data.campaigns || []);
      return data;
    });
  }

  function loadPlaceholders(name) {
    if (!name) {
      setPlaceholders(CORE_SCRIPT_PLACEHOLDERS.map((item) => ({ ...item, group: 'core' })));
      return Promise.resolve();
    }
    return api(`/api/call-scripts/placeholders?campaign=${encodeURIComponent(name)}`)
      .then((data) => setPlaceholders(data.placeholders || []))
      .catch(() => setPlaceholders(CORE_SCRIPT_PLACEHOLDERS.map((item) => ({ ...item, group: 'core' }))));
  }

  function applyScript(name, fromScript, list = scripts) {
    setCampaign(name);
    setError('');
    loadPlaceholders(name);
    if (fromScript) {
      setScriptId(fromScript.id);
      setTitle(fromScript.title || DEFAULT_SCRIPT_TITLE);
      setSteps(fromScript.steps?.length
        ? fromScript.steps.map((step) => ({
            label: step.label || '',
            text: step.text || '',
            fields: Array.isArray(step.fields) ? step.fields.map((field) => ({ label: field.label || '', token: field.token || '' })) : [],
          }))
        : DEFAULT_SCRIPT_STEPS.map((step) => ({ ...step })));
      return;
    }
    const existing = list.find((row) => row.campaign === name);
    if (existing) {
      setScriptId(existing.id);
      setTitle(existing.title || DEFAULT_SCRIPT_TITLE);
      setSteps(existing.steps?.length
        ? existing.steps.map((step) => ({
            label: step.label || '',
            text: step.text || '',
            fields: Array.isArray(step.fields) ? step.fields.map((field) => ({ label: field.label || '', token: field.token || '' })) : [],
          }))
        : DEFAULT_SCRIPT_STEPS.map((step) => ({ ...step })));
    } else {
      setScriptId(null);
      setTitle(DEFAULT_SCRIPT_TITLE);
      setSteps(DEFAULT_SCRIPT_STEPS.map((step) => ({ ...step })));
    }
  }

  useEffect(() => {
    loadPlaceholders('');
    loadList()
      .then((data) => {
        const first = data.scripts?.[0]?.campaign || data.campaigns?.[0] || '';
        if (first) applyScript(first, data.scripts?.find((row) => row.campaign === first), data.scripts || []);
      })
      .catch((err) => setError(err.message));
  }, []);

  function insertToken(token) {
    setSteps((rows) => rows.map((step, index) => {
      if (index !== focusStep) return step;
      return { ...step, text: `${step.text || ''}${step.text ? ' ' : ''}{${token}}` };
    }));
  }

  async function save() {
    if (!write) return onNotice?.('You need write access.');
    if (!campaign.trim()) return setError('Choose or type a campaign name.');
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/call-scripts', {
        method: 'PUT',
        body: { campaign: campaign.trim(), title, steps },
      });
      onNotice?.(`Script saved for ${data.script.campaign}.`);
      const list = await loadList();
      applyScript(data.script.campaign, data.script, list.scripts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!write || !scriptId) return;
    setBusy(true);
    setError('');
    try {
      await api(`/api/call-scripts/${scriptId}`, { method: 'DELETE' });
      onNotice?.('Call script removed.');
      const list = await loadList();
      const next = list.scripts?.[0] || null;
      if (next) applyScript(next.campaign, next, list.scripts || []);
      else {
        setCampaign('');
        setScriptId(null);
        setTitle(DEFAULT_SCRIPT_TITLE);
        setSteps(DEFAULT_SCRIPT_STEPS.map((step) => ({ ...step })));
        loadPlaceholders('');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const campaignOptions = Array.from(new Set([...(campaigns || []), ...scripts.map((row) => row.campaign)].filter(Boolean)));

  return (
    <PageShell
      crumb="Configure"
      title="Call scripts"
      actions={write ? (
        <>
          {scriptId ? <button type="button" className="btn soft sm" disabled={busy} onClick={remove}>Delete</button> : null}
          <button type="button" className="btn pri sm" disabled={busy} onClick={save}>{busy ? 'Saving…' : 'Save script'}</button>
        </>
      ) : null}
    >
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: 16 }}>
        <div className="panel">
          <div className="phead"><h3>Campaigns</h3></div>
          <div className="list" style={{ boxShadow: 'none', borderRadius: 0 }}>
            {campaignOptions.map((name) => (
              <button
                key={name}
                type="button"
                className="li"
                style={{ width: '100%', textAlign: 'left', background: campaign === name ? 'var(--wash, #FDFAF4)' : '#fff', border: 0, cursor: 'pointer' }}
                onClick={() => applyScript(name)}
              >
                <div className="lt"><b>{name}</b><span>{scripts.some((row) => row.campaign === name) ? 'Script saved' : 'No script yet'}</span></div>
              </button>
            ))}
            {!campaignOptions.length ? <div className="pbody"><p className="p12">No campaigns yet. Leads with a campaign name will appear here.</p></div> : null}
          </div>
        </div>
        <div className="panel">
          <div className="pbody stack g12">
            <p className="p12">Write one discovery script per campaign. Chips come from fields on leads in that campaign. Use {'{name}'} so open call mode shows that lead’s details.</p>
            <label className="field">
              <span>Campaign</span>
              <input
                className="ni"
                list="call-script-campaigns"
                value={campaign}
                onChange={(event) => {
                  const name = event.target.value;
                  setCampaign(name);
                  const existing = scripts.find((row) => row.campaign === name);
                  if (existing) applyScript(name, existing);
                  else loadPlaceholders(name);
                }}
                placeholder="Campaign / source detail"
                disabled={!write}
              />
              <datalist id="call-script-campaigns">
                {campaignOptions.map((name) => <option key={name} value={name} />)}
              </datalist>
            </label>
            <label className="field">
              <span>Script title</span>
              <input className="ni" value={title} onChange={(event) => setTitle(event.target.value)} disabled={!write} />
            </label>
            <div>
              <div className="m9" style={{ marginBottom: 8 }}>Insert lead field</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {placeholders.map((item) => (
                  <button key={item.token} type="button" className="chipx" disabled={!write} onClick={() => insertToken(item.token)} title={`{${item.token}}`}>
                    {item.label}
                  </button>
                ))}
                {!placeholders.length ? <span className="p12">Pick a campaign to load field chips.</span> : null}
              </div>
            </div>
            <div className="stack g10">
              {steps.map((step, index) => (
                <div key={index} className="card" style={{ padding: 12 }}>
                  <div className="row between" style={{ marginBottom: 8 }}>
                    <span className="m9">Step {index + 1}</span>
                    {steps.length > 1 && write ? (
                      <button type="button" className="btn soft xs" onClick={() => setSteps((rows) => rows.filter((_, i) => i !== index))}>Remove</button>
                    ) : null}
                  </div>
                  <input
                    className="ni"
                    style={{ marginBottom: 8 }}
                    value={step.label}
                    placeholder="Step label"
                    disabled={!write}
                    onFocus={() => setFocusStep(index)}
                    onChange={(event) => setSteps((rows) => rows.map((row, i) => (i === index ? { ...row, label: event.target.value } : row)))}
                  />
                  <textarea
                    className="note-area"
                    style={{ minHeight: 72 }}
                    value={step.text}
                    placeholder="What should the counsellor ask? e.g. Am I speaking with {firstName}?"
                    disabled={!write}
                    onFocus={() => setFocusStep(index)}
                    onChange={(event) => setSteps((rows) => rows.map((row, i) => (i === index ? { ...row, text: event.target.value } : row)))}
                  />
                  <div style={{ marginTop: 10 }}>
                    <div className="m9" style={{ marginBottom: 6 }}>Fields (optional)</div>
                    {(step.fields || []).map((field, fieldIndex) => (
                      <div key={fieldIndex} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                        <input
                          className="ni"
                          style={{ flex: 1.4 }}
                          value={field.label}
                          placeholder="Field label e.g. Class"
                          disabled={!write}
                          onChange={(event) => setSteps((rows) => rows.map((row, i) => {
                            if (i !== index) return row;
                            const fields = (row.fields || []).map((item, j) => (j === fieldIndex ? { ...item, label: event.target.value } : item));
                            return { ...row, fields };
                          }))}
                        />
                        <input
                          className="ni"
                          style={{ flex: 1 }}
                          value={field.token || ''}
                          placeholder="token e.g. class"
                          disabled={!write}
                          onChange={(event) => setSteps((rows) => rows.map((row, i) => {
                            if (i !== index) return row;
                            const fields = (row.fields || []).map((item, j) => (j === fieldIndex ? { ...item, token: event.target.value } : item));
                            return { ...row, fields };
                          }))}
                        />
                        {write ? (
                          <button
                            type="button"
                            className="btn soft xs"
                            onClick={() => setSteps((rows) => rows.map((row, i) => (i !== index ? row : { ...row, fields: (row.fields || []).filter((_, j) => j !== fieldIndex) })))}
                          >
                            ×
                          </button>
                        ) : null}
                      </div>
                    ))}
                    {write ? (
                      <button
                        type="button"
                        className="btn soft xs"
                        onClick={() => setSteps((rows) => rows.map((row, i) => (i !== index ? row : { ...row, fields: [...(row.fields || []), { label: '', token: '' }] })))}
                      >
                        + Add field
                      </button>
                    ) : null}
                  </div>
                </div>
              ))}
              {write ? (
                <button type="button" className="btn soft sm" onClick={() => setSteps((rows) => [...rows, { label: '', text: '', fields: [] }])}>+ Add step</button>
              ) : null}
            </div>
            {error ? <p className="err">{error}</p> : null}
          </div>
        </div>
      </div>
    </PageShell>
  );
}
