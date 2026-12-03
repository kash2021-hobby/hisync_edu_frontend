import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from './api.js';
import { CallMode } from './callMode.jsx';
import { Av, Dialog, Glyph, Pi, Ring, scoreC, scoreL } from './ui.jsx';

const STAGES = [
  { k: 'new', n: 'New', c: 'sky' },
  { k: 'talking', n: 'Talking', c: 'violet' },
  { k: 'visit', n: 'Visit booked', c: 'sun' },
  { k: 'visited', n: 'Visited', c: 'mint' },
  { k: 'negotiation', n: 'Negotiation', c: 'pink' },
  { k: 'won', n: 'Won', c: 'mint' },
  { k: 'lost', n: 'Lost', c: 'ink' },
];
const STAGE_ORDER = ['new', 'talking', 'visit', 'visited', 'negotiation', 'won'];
const STAGE_TAG = { sky: 'sky', violet: 'vio', sun: 'sun', mint: 'mint', pink: 'pink', ink: 'ink' };
const SOURCE_NAME = {
  manual: 'Manual', 'walk-in': 'Walk-in', referral: 'Referral', call: 'Call', portal: 'Portal',
  instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', meta: 'Meta lead ad',
  google: 'Google Business', sheets: 'Google Sheet', youtube: 'YouTube', public_site: 'Website',
  webhook: 'Landing page',
};
const NOTE_CHIPS = ['Wants morning batch', 'Parent will decide', 'Fee is the blocker', 'Needs follow-up', 'Site visit pending'];

function initials(name = '') {
  return name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '•';
}

function ago(value) {
  if (!value) return '';
  const mins = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function StageTag({ stageKey, sm }) {
  const stage = STAGES.find((item) => item.k === stageKey) || STAGES[0];
  return <span className={'tag ' + STAGE_TAG[stage.c]} style={sm ? { height: 18, fontSize: 8.5 } : undefined}><i />{stage.n}</span>;
}

function Steps({ stageKey }) {
  const order = STAGE_ORDER.indexOf(stageKey);
  return (
    <div className="enq-steps" aria-hidden="true">
      {STAGE_ORDER.map((key, index) => (
        <i key={key} className={index < order ? 'done' : index === order ? 'cur' : ''} />
      ))}
    </div>
  );
}

const HIDDEN_META_FIELDS = new Set([
  'id', 'created_time', 'ad_id', 'ad_name', 'adset_id', 'adset_name', 'campaign_id', 'campaign_name', 'form_id',
]);

function cleanFieldValue(value) {
  if (value == null) return value;
  const text = String(value).trim();
  const match = text.match(/^[a-zA-Z]:([\s\S]+)$/);
  return match ? match[1].trim() : text;
}

function sheetFields(lead) {
  return Array.isArray(lead.fields)
    ? lead.fields
      .filter((field) => field && field.label)
      .filter((field) => !HIDDEN_META_FIELDS.has(String(field.label).trim().toLowerCase()))
      .map((field) => {
        const cleaned = { ...field, value: cleanFieldValue(field.value) };
        return String(field.label).trim().toLowerCase() === 'form_name' ? { ...cleaned, label: 'Form name' } : cleaned;
      })
    : [];
}

function pickField(fields, ...needles) {
  for (const field of fields) {
    const label = String(field.label || '').toLowerCase();
    const value = String(field.value || '').trim();
    if (!value) continue;
    if (needles.some((needle) => label.includes(needle))) return value;
  }
  return '';
}

/** Build overview blocks from CRM columns + optional sheet `fields` JSON. */
function overviewModel(lead) {
  const fields = sheetFields(lead);
  const fromSheet = fields.length > 0;
  const wantRaw = lead.need
    || pickField(fields, 'need', 'looking', 'interest', 'requirement', 'course', 'programme')
    || lead.budget
    || pickField(fields, 'budget', 'fee')
    || 'No need captured yet';
  const want = /^\d{4}$/.test(String(wantRaw || '').trim()) ? 'No need captured yet' : wantRaw;
  const property = lead.propertyName || pickField(fields, 'property', 'project', 'course', 'programme', 'batch');
  const budget = lead.budget || pickField(fields, 'budget', 'fee', 'price');
  const phone = lead.phone || pickField(fields, 'phone', 'mobile', 'whatsapp');
  const email = lead.email || pickField(fields, 'email');

  const primary = fromSheet
    ? fields.map((field) => [field.label, String(field.value || '').trim() || '—'])
    : [
      ['Phone', phone || '—'],
      ['Email', email || '—'],
      ['Budget', budget || '—'],
      ['Need', lead.need || '—'],
      ['Property', property || '—'],
    ];

  const workspace = [
    ['Stage', STAGES.find((item) => item.k === lead.stage)?.n || lead.stage || '—'],
    ['Priority', lead.priority || '—'],
    ['Lead arrived', lead.createdAt ? new Date(lead.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'],
    ['Follow-up', lead.followUpAt ? new Date(lead.followUpAt).toLocaleString('en-IN') : '—'],
    ['Manager', lead.managerName || 'Unassigned'],
    ['Owner', lead.ownerName || 'Unassigned'],
    ['Score', lead.score != null ? String(lead.score) : '0'],
    ['Campaign', lead.sourceDetail || '—'],
  ];

  return {
    want,
    wantMeta: [property || null, scoreL(lead.score), lead.score ?? 0].filter((part) => part !== null && part !== '').join(' · '),
    primaryTitle: fromSheet ? 'From sheet' : 'Enquiry details',
    primaryFromSheet: fromSheet,
    primary,
    workspace,
    fit: (property || budget) ? { title: property || 'Interest', sub: want, budget: /^\d+$/.test(String(budget || '').trim()) ? '₹' + Number(budget).toLocaleString('en-IN') : budget || '—' } : null,
    attribution: {
      source: SOURCE_NAME[lead.source] || lead.source,
      detail: lead.sourceDetail || 'No campaign detail',
      when: ago(lead.lastActivityAt),
      key: lead.source,
    },
  };
}

function FactGrid({ rows }) {
  return (
    <div className="enq-facts">
      {rows.map(([label, value, tone]) => (
        <div key={label}>
          <div className="k">{label}</div>
          <div className="v" style={{ color: tone === 'pink' ? 'var(--pink-d)' : !value || value === '—' ? 'var(--muted)' : 'var(--ink)' }}>{value || '—'}</div>
        </div>
      ))}
    </div>
  );
}


function SectionCard({ section }) {
  return (
    <section className={'enq-sec ' + section.tone}>
      <div className="enq-sec-h">
        <b>{section.title}</b>
        <span className="n">{section.num}</span>
      </div>
      <div className="enq-sec-b">
        {section.head ? (
          <div className="enq-sec-head">
            <div className="grow" style={{ minWidth: 0 }}>
              <div style={{ fontSize: 13.5, fontWeight: 800, lineHeight: 1.35 }}>{section.head.primary}</div>
              {section.head.sub ? <div className="p12" style={{ marginTop: 3 }}>{section.head.sub}</div> : null}
            </div>
            {section.head.right ? (
              <div style={{ textAlign: 'right', flex: 'none' }}>
                <div style={{ fontFamily: 'var(--f-display)', fontWeight: 800, fontSize: 16 }}>{section.head.right}</div>
                {section.head.rightSub ? <div className="m9" style={{ marginTop: 2 }}>{section.head.rightSub}</div> : null}
              </div>
            ) : null}
          </div>
        ) : null}
        {section.rows.length ? <FactGrid rows={section.rows} /> : null}
        {section.objection ? (
          <div className="enq-objection">
            <div className="m9" style={{ color: 'var(--pink-d)' }}>Objection on record</div>
            <div style={{ fontWeight: 800, color: 'var(--pink-d)', marginTop: 4 }}>{section.objection}</div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

/** Call answers: one card per script question — card name is the question heading, body is the written answer. */
function scriptAnswersSections(checks) {
  const toneFor = (label) => {
    const text = String(label || '').toLowerCase();
    if (/interest|want|need|exam|year|target/.test(text)) return 'vio';
    if (/context|class|grade|board|score|school|city|student|name|weak|language|today|confirm|speak/.test(text)) return 'sky';
    if (/course|mode|batch|timing|seat|start|fit/.test(text)) return 'mint';
    return 'sun';
  };
  const markSub = { right: 'Marked Right', answer: 'Marked Answer', wrong: 'Marked Wrong (corrected)' };
  return (checks || [])
    .filter((item) => item.mark)
    .map((item, index) => {
      const label = item.label || `Step ${index + 1}`;
      const objection = /objection|blocker|concern/.test(label.toLowerCase()) && item.answer ? item.answer : '';
      const rows = Array.isArray(item.fields) && item.fields.length
        ? item.fields.filter((field) => field?.value).map((field) => [field.label, field.value])
        : [];
      return {
        num: String(index + 1).padStart(2, '0'),
        title: label,
        tone: toneFor(label),
        head: rows.length || objection ? null : { primary: item.answer || '✓ Correct as asked', sub: markSub[item.mark] || '' },
        rows,
        objection,
      };
    })
    .filter((section) => section.head || section.rows.length || section.objection);
}

function ScriptAnswers({ checks, lead, view, when }) {
  if (!checks?.length) return null;
  const sections = scriptAnswersSections(checks, lead, view);
  if (!sections.length) return null;
  return (
    <>
      <div className="m9" style={{ marginTop: 2 }}>Call answers · {when ? ago(when) : ''}</div>
      {sections.map((section) => <SectionCard section={section} key={section.title} />)}
    </>
  );
}

function LeadForm({ onClose, onSaved }) {
  const [form, setForm] = useState({ name: '', phone: '', email: '', budget: '', need: '', source: 'referral' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });
  return (
    <Dialog title="Add enquiry" onClose={onClose}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        setError('');
        try {
          await api('/api/leads', { method: 'POST', body: { ...form, email: form.email || null } });
          onSaved();
        } catch (err) {
          setError(err.message);
          setBusy(false);
        }
      }}>
        <label className="field"><span>Name</span><input className="ni" value={form.name} onChange={set('name')} required /></label>
        <label className="field"><span>Phone</span><input className="ni" value={form.phone} onChange={set('phone')} /></label>
        <label className="field"><span>Looking for</span><input className="ni" value={form.need} onChange={set('need')} /></label>
        <label className="field"><span>Budget</span><input className="ni" value={form.budget} onChange={set('budget')} /></label>
        {error ? <p className="err">{error}</p> : null}
        <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="btn soft sm" type="button" onClick={onClose}>Cancel</button>
          <button className="btn pri sm" disabled={busy} type="submit">{busy ? 'Saving…' : 'Save enquiry'}</button>
        </div>
      </form>
    </Dialog>
  );
}

function Overview({ lead, onNotice, events }) {
  const view = overviewModel(lead);
  const latestChecks = (events || []).find((event) => event.type === 'call' && Array.isArray(event.meta?.scriptChecks) && event.meta.scriptChecks.length);
  const latestWhen = latestChecks?.createdAt || null;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <div className="m9" style={{ marginBottom: 7 }}>What they want</div>
        <div className="enq-want">
          <span style={{ width: 30, height: 30, borderRadius: 9, background: 'var(--sun-t)', color: 'var(--sun-d)', display: 'grid', placeItems: 'center', flex: 'none' }}><Glyph n="target" s={15} /></span>
          <div>
            <div style={{ fontSize: 12.5, fontWeight: 700, lineHeight: 1.45 }}>{view.want}</div>
            <div className="p12" style={{ marginTop: 4 }}>{view.wantMeta}</div>
          </div>
        </div>
      </div>

      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 7 }}>
          <span className="m9">{view.primaryTitle}</span>
          <div style={{ flex: 1 }} />
          {view.primaryFromSheet ? <span className="m9">Sheet columns</span> : (
            <button type="button" className="btnlink" onClick={() => onNotice('Field editing opens the record form.')}>Edit</button>
          )}
        </div>
        <FactGrid rows={view.primary} />
      </div>

      <ScriptAnswers checks={latestChecks?.meta?.scriptChecks} lead={lead} view={view} when={latestWhen} />

      {view.fit ? (
        <div>
          <div className="m9" style={{ marginBottom: 7 }}>Property / interest</div>
          <div className="card flat" style={{ padding: 13 }}>
            <div style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
              <span style={{ width: 30, height: 30, borderRadius: 9, background: 'var(--mint-t)', color: 'var(--mint-d)', display: 'grid', placeItems: 'center', flex: 'none' }}><Glyph n="home" s={15} /></span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 12.5, fontWeight: 800 }}>{view.fit.title}</div>
                <div className="p12" style={{ marginTop: 3 }}>{view.fit.sub}</div>
              </div>
              <div style={{ textAlign: 'right', flex: 'none' }}>
                <div style={{ fontFamily: 'var(--f-display)', fontWeight: 800, fontSize: 15 }}>{view.fit.budget}</div>
                <div className="p12">budget</div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div>
        <div className="m9" style={{ marginBottom: 7 }}>Workspace</div>
        <FactGrid rows={view.workspace} />
      </div>

      <div>
        <div className="m9" style={{ marginBottom: 7 }}>Attribution</div>
        <div className="card flat" style={{ padding: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
          <Pi k={view.attribution.key} s={28} r={8} />
          <div className="grow" style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>{view.attribution.source}</div>
            <div className="p12 trunc">{view.attribution.detail}</div>
          </div>
          <span className="m9 nowrap">{view.attribution.when}</span>
        </div>
      </div>
    </div>
  );
}

function activityTone(type) {
  if (type === 'call') return { bg: 'var(--mint-t)', fg: 'var(--mint-d)', icon: 'phone', label: 'Call' };
  if (type === 'visit') return { bg: 'var(--sky-t)', fg: 'var(--sky-d)', icon: 'cal', label: 'Demo' };
  if (type === 'stage') return { bg: 'var(--sun-t)', fg: 'var(--sun-d)', icon: 'check', label: 'Stage' };
  if (type === 'followup') return { bg: 'var(--mint-t)', fg: 'var(--mint-d)', icon: 'clock', label: 'Follow-up' };
  if (type === 'note') return { bg: 'var(--violet-t)', fg: 'var(--violet-d)', icon: 'spark', label: 'Note' };
  if (type === 'created') return { bg: 'var(--sky-t)', fg: 'var(--sky-d)', icon: 'spark', label: 'Created' };
  return { bg: 'var(--violet-t)', fg: 'var(--violet-d)', icon: 'spark', label: type || 'Update' };
}

function Activity({ events }) {
  if (!events.length) {
    return <div className="enq-empty"><span className="ic"><Glyph n="spark" s={18} /></span><b>No activity yet</b><p>Calls, notes and stage moves show up here.</p></div>;
  }
  return (
    <div className="enq-tl">
      {events.map((event) => {
        const tone = activityTone(event.type);
        return (
          <div className="enq-tli" key={event.id}>
            <span className="bullet" style={{ background: tone.bg, color: tone.fg }}>
              <Glyph n={tone.icon} s={10} />
            </span>
            <div className="hd">
              <b>{event.summary}</b>
              <span className="t">{ago(event.createdAt)}</span>
            </div>
            <div className="bd">{tone.label}</div>
          </div>
        );
      })}
    </div>
  );
}

function Notes({ write, canPrivateNotes, note, setNote, onSave, privateNote, setPrivateNote, onSavePrivate, callNotes }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {callNotes?.length ? (
        <>
          <div className="m9">Call notes</div>
          <div className="card flat" style={{ padding: 4 }}>
            {callNotes.map((event) => (
              <div className="enq-answer-row" key={event.id}>
                <div className="grow" style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>{event.meta?.note}</div>
                  <div className="p12" style={{ marginTop: 2 }}>{event.meta?.disposition || 'Call'} · {ago(event.createdAt)}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="hr" />
        </>
      ) : null}
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {NOTE_CHIPS.map((chip) => (
          <button key={chip} type="button" className="chipx" onClick={() => setNote((value) => (value ? `${value} ${chip}. ` : `${chip}. `))}>+ {chip}</button>
        ))}
      </div>
      <textarea className="note-area" value={note} onChange={(event) => setNote(event.target.value)} placeholder="What did you learn? What happens next?" disabled={!write} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button type="button" className="btn ink sm" disabled={!write || !note.trim()} onClick={onSave}>Save note</button>
        <span className="p12" style={{ alignSelf: 'center' }}>Visible to manager and the student’s counsellor only.</span>
      </div>
      {canPrivateNotes ? (
        <>
          <div className="hr" />
          <div className="m9">Private · manager only</div>
          <textarea
            className="note-area"
            style={{ minHeight: 60, background: 'var(--wash, #FDFAF4)' }}
            value={privateNote}
            onChange={(event) => setPrivateNote(event.target.value)}
            placeholder="Approvals, escalations, discount rationale…"
            disabled={!write}
          />
          <button type="button" className="btn soft sm" style={{ alignSelf: 'flex-start' }} disabled={!write} onClick={onSavePrivate}>
            Save private note
          </button>
        </>
      ) : null}
    </div>
  );
}

function CallRecords({ events }) {
  const calls = (events || []).filter((event) => event.type === 'call');
  if (!calls.length) {
    return (
      <div className="enq-empty">
        <span className="ic" style={{ background: 'var(--mint-t)', color: 'var(--mint-d)' }}><Glyph n="phone" s={18} /></span>
        <b>No logged calls yet</b>
        <p>Open call mode, talk, then Save — logged calls show here.</p>
      </div>
    );
  }
  return (
    <div className="enq-tl">
      {calls.map((event) => {
        const meta = event.meta || {};
        const title = meta.disposition || event.summary;
        const bits = [
          meta.recordingLabel || null,
          event.actorName || null,
        ].filter(Boolean);
        return (
          <div className="enq-tli" key={event.id}>
            <span className="bullet" style={{ background: 'var(--mint-t)', color: 'var(--mint-d)' }}>
              <Glyph n="phone" s={10} />
            </span>
            <div className="hd">
              <b>{title}</b>
              <span className="t">{ago(event.createdAt)}</span>
            </div>
            <div className="bd">{bits.length ? bits.join(' · ') : 'Call logged'}</div>
            {meta.note ? <div className="bd" style={{ marginTop: 4 }}>{meta.note}</div> : null}
          </div>
        );
      })}
    </div>
  );
}

function StudentDetail({ detail, write, canPrivateNotes, onNotice, onReload, onOpenCall }) {
  const [tab, setTab] = useState('overview');
  const [note, setNote] = useState('');
  const [privateNote, setPrivateNote] = useState('');
  const lead = detail?.lead || null;

  useEffect(() => {
    setPrivateNote(lead?.privateNote || '');
    setNote('');
  }, [lead?.id, lead?.privateNote]);

  if (!lead) {
    return (
      <div className="enq-col-c">
        <div className="enq-empty"><span className="ic"><Glyph n="inbox" s={18} /></span><b>Select an enquiry</b><p>Pick a student from the list to open their 360° record.</p></div>
      </div>
    );
  }
  const events = detail.events || [];
  const order = STAGE_ORDER.indexOf(lead.stage);

  async function saveNote() {
    if (!note.trim() || !write) return;
    try {
      await api('/api/leads/' + lead.id + '/notes', { method: 'POST', body: { summary: note.trim() } });
      setNote('');
      onNotice('Note saved to the record.');
      onReload();
    } catch (err) {
      onNotice(err.message);
    }
  }

  async function savePrivateNote() {
    if (!write) return onNotice('You need write access.');
    try {
      await api('/api/leads/' + lead.id, { method: 'PATCH', body: { privateNote: privateNote.trim() || null } });
      onNotice('Private note saved.');
      onReload();
    } catch (err) {
      onNotice(err.message);
    }
  }

  return (
    <div className="enq-col-c">
      <div className="enq-dhead">
        <div className="enq-dhead-top">
          <Av ini={initials(lead.name)} s={42} i={1} k={lead.source} />
          <div className="enq-dhead-id">
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
              <h2 className="trunc">{lead.name}</h2>
              <span className="m9 nowrap" style={{ flex: 'none' }}>{String(lead.id).slice(0, 8)}</span>
            </div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 5, flexWrap: 'wrap' }}>
              <StageTag stageKey={lead.stage} sm />
              {lead.score >= 75 ? <span className="tag or"><i />Hot</span> : null}
              <span className="dotsep" />
              <span className="p12 nowrap">{SOURCE_NAME[lead.source] || lead.source} · {lead.need || lead.sourceDetail || '—'}</span>
            </div>
          </div>
          <div className="enq-dhead-acts">
            <button
              type="button"
              className="btn pri"
              onClick={() => onOpenCall?.(lead.id)}
            >
              <Glyph n="phone" s={15} />Call
            </button>
            <button
              type="button"
              className="btn white"
              onClick={() => {
                const href = waHref(lead.phone);
                if (!href) return onNotice('No phone on this enquiry.');
                window.open(href, '_blank', 'noopener,noreferrer');
              }}
            >
              <Glyph n="chat" s={15} />WhatsApp
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 13 }}>
          <div style={{ flex: 1 }}><Steps stageKey={lead.stage} /></div>
          <span className="m9 nowrap">{order >= 0 ? `Step ${order + 1} of ${STAGE_ORDER.length}` : (STAGES.find((s) => s.k === lead.stage)?.n || lead.stage)}</span>
        </div>
      </div>

      <div className="enq-dtabs">
        {[['overview', 'Overview'], ['activity', 'Journey', events.length], ['records', 'Call records'], ['notes', 'Update']].map(([key, label, count]) => (
          <button key={key} type="button" className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
            {label}{count ? <span className="c">{count}</span> : null}
          </button>
        ))}
      </div>

      <div className="enq-dbody">
        {tab === 'overview' ? <Overview lead={lead} onNotice={onNotice} events={events} /> : null}
        {tab === 'activity' ? <Activity events={events} /> : null}
        {tab === 'records' ? <CallRecords events={events} /> : null}
        {tab === 'notes' ? (
          <Notes
            write={write}
            canPrivateNotes={canPrivateNotes}
            note={note}
            setNote={setNote}
            onSave={saveNote}
            privateNote={privateNote}
            setPrivateNote={setPrivateNote}
            onSavePrivate={savePrivateNote}
            callNotes={(events || []).filter((event) => event.type === 'call' && event.meta?.note)}
          />
        ) : null}
      </div>
    </div>
  );
}

function toLocalParts(value) {
  if (!value) return { date: '', time: '' };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: '', time: '' };
  const pad = (n) => String(n).padStart(2, '0');
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

function phoneHref(phone) {
  const raw = String(phone || '').replace(/\s/g, '');
  return raw ? `tel:${raw}` : '';
}

function waHref(phone) {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

function DemoBookDialog({ lead, write, onClose, onNotice, onReload }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState('');
  const [batchId, setBatchId] = useState('');
  const [demoMode, setDemoMode] = useState('offline');
  const [whenAt, setWhenAt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const course = courses.find((item) => item.id === courseId) || null;
  const batches = course?.batches || [];

  useEffect(() => {
    api('/api/courses')
      .then((data) => {
        const rows = data.courses || [];
        setCourses(rows);
        if (rows[0]) {
          setCourseId(rows[0].id);
          setBatchId(rows[0].batches?.[0]?.id || '');
          setDemoMode(/online|live|recorded/i.test(rows[0].mode || '') ? 'online' : 'offline');
        }
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!course) return;
    const first = course.batches?.[0]?.id || '';
    if (!course.batches?.some((item) => item.id === batchId)) setBatchId(first);
  }, [courseId, course, batchId]);

  async function save(event) {
    event.preventDefault();
    if (!write) return onNotice('You need write access.');
    if (!courseId) return setError('Choose a course.');
    if (!batchId) return setError('Choose a batch.');
    if (!whenAt) return setError('Pick a demo date and time.');
    setBusy(true);
    setError('');
    try {
      await api('/api/visits', {
        method: 'POST',
        body: {
          leadId: lead.id,
          courseId,
          batchId,
          type: demoMode === 'online' ? 'video' : 'site',
          notes: demoMode === 'online' ? 'Online demo' : 'Offline demo',
          startAt: new Date(whenAt).toISOString(),
        },
      });
      onNotice(demoMode === 'online' ? 'Online demo booked.' : 'Offline demo booked.');
      onReload();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog title="Book a demo class" onClose={onClose}>
      <p className="p12" style={{ marginBottom: 12 }}>For {lead.name}. Choose online or offline, then pick a course and batch.</p>
      <form onSubmit={save}>
        <div className="field">
          <span>Demo mode</span>
          <div className="row g6" style={{ marginTop: 6 }}>
            {[
              ['offline', 'Offline'],
              ['online', 'Online'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                className={'chip' + (demoMode === key ? ' on' : '')}
                disabled={busy}
                onClick={() => setDemoMode(key)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <label className="field">
          <span>Course</span>
          <select
            className="ni"
            required
            value={courseId}
            onChange={(event) => {
              const nextId = event.target.value;
              setCourseId(nextId);
              const next = courses.find((item) => item.id === nextId);
              if (next) setDemoMode(/online|live|recorded/i.test(next.mode || '') ? 'online' : 'offline');
            }}
            disabled={busy || !courses.length}
          >
            {!courses.length ? <option value="">No courses yet</option> : null}
            {courses.map((item) => (
              <option key={item.id} value={item.id}>{item.name} · {item.mode}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Batch</span>
          <select className="ni" required value={batchId} onChange={(event) => setBatchId(event.target.value)} disabled={busy || !batches.length}>
            {!batches.length ? <option value="">No batches on this course</option> : null}
            {batches.map((item) => (
              <option key={item.id} value={item.id}>{item.name}{item.timing ? ` · ${item.timing}` : ''}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Date &amp; time</span>
          <input className="ni" type="datetime-local" required value={whenAt} onChange={(event) => setWhenAt(event.target.value)} disabled={busy} />
        </label>
        {error ? <p className="err">{error}</p> : null}
        {!courses.length ? <p className="p12">Add a course under Courses &amp; batches first.</p> : null}
        <div className="row g8" style={{ justifyContent: 'flex-end', marginTop: 16 }}>
          <button className="btn soft sm" type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="btn pri sm" type="submit" disabled={busy || !courses.length}>{busy ? 'Booking…' : 'Confirm demo'}</button>
        </div>
      </form>
    </Dialog>
  );
}

function RightRail({ detail, write, onNotice, onReload, onOpenCall }) {
  const navigate = useNavigate();
  const [fuOpen, setFuOpen] = useState(false);
  const [fuDate, setFuDate] = useState('');
  const [fuTime, setFuTime] = useState('');
  const [fuNote, setFuNote] = useState('');
  const [pendingStage, setPendingStage] = useState(null);
  const [stageNote, setStageNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const lead = detail?.lead;
  useEffect(() => {
    setFuOpen(false);
    setFuDate('');
    setFuTime('');
    setFuNote('');
    setDemoOpen(false);
  }, [lead?.id]);
  if (!lead) {
    return <div className="enq-col-r"><div className="enq-empty"><b>Compose</b><p>Stage moves and next steps appear when an enquiry is open.</p></div></div>;
  }

  async function patch(body, message) {
    if (!write) return onNotice('You need write access.');
    try {
      await api('/api/leads/' + lead.id, { method: 'PATCH', body });
      onNotice(message);
      onReload();
    } catch (err) {
      onNotice(err.message);
    }
  }

  function openFollowUp() {
    if (!write) return onNotice('You need write access.');
    const parts = toLocalParts(lead.followUpAt);
    setFuDate(parts.date);
    setFuTime(parts.time);
    setFuNote(lead.followUpNote || '');
    setFuOpen(true);
  }

  async function saveFollowUp() {
    if (!write) return onNotice('You need write access.');
    if (!fuDate || !fuTime) return onNotice('Pick a follow-up date and time.');
    if (!fuNote.trim()) return onNotice('Add a follow-up note.');
    const whenAt = new Date(`${fuDate}T${fuTime}`);
    if (Number.isNaN(whenAt.getTime())) return onNotice('Pick a valid date and time.');
    setBusy(true);
    try {
      await api('/api/leads/' + lead.id, {
        method: 'PATCH',
        body: { followUpAt: whenAt.toISOString(), followUpNote: fuNote.trim() },
      });
      onNotice(lead.ownerName ? `Follow-up set · notified ${lead.ownerName}` : 'Follow-up set.');
      setFuOpen(false);
      onReload();
    } catch (err) {
      onNotice(err.message);
    } finally {
      setBusy(false);
    }
  }

  function askStage(stage) {
    if (!write) return onNotice('You need write access.');
    if (stage.k === 'new') {
      patch({ stage: 'new' }, 'Moved to New');
      setPendingStage(null);
      setStageNote('');
      return;
    }
    setPendingStage(stage);
    setStageNote('');
  }

  async function confirmStage() {
    if (!pendingStage || !stageNote.trim()) return;
    setBusy(true);
    try {
      await api('/api/leads/' + lead.id, {
        method: 'PATCH',
        body: { stage: pendingStage.k, note: stageNote.trim() },
      });
      onNotice(`Moved to ${pendingStage.n}`);
      setPendingStage(null);
      setStageNote('');
      onReload();
    } catch (err) {
      onNotice(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="enq-col-r">
      <div className="enq-railsec">
        <div className="m9" style={{ marginBottom: 9 }}>Follow-up</div>
        {!fuOpen ? (
          <>
            {lead.followUpAt ? (
              <div style={{ background: 'var(--mint-t)', borderRadius: 10, padding: 10, marginBottom: 8 }}>
                <div style={{ fontSize: 12, fontWeight: 700 }}>{new Date(lead.followUpAt).toLocaleString('en-IN')}</div>
                <div className="p12" style={{ marginTop: 4 }}>{lead.followUpNote || 'No note'}</div>
                <div className="p12" style={{ marginTop: 4 }}>{lead.ownerName || 'Unassigned'}</div>
              </div>
            ) : (
              <div className="p12" style={{ marginBottom: 8 }}>No follow-up scheduled yet.</div>
            )}
            <button type="button" className="btn pri" style={{ width: '100%', height: 40, fontSize: 13 }} disabled={!write} onClick={openFollowUp}>
              <Glyph n="clock" s={15} />{lead.followUpAt ? 'Edit follow-up' : 'Set follow-up'}
            </button>
          </>
        ) : (
          <>
            <div className="enq-fu-pickers" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 8 }}>
              <label className="field">
                <span className="m9">Date</span>
                <input className="ni" type="date" value={fuDate} onChange={(event) => setFuDate(event.target.value)} disabled={!write || busy} style={{ height: 36, fontSize: 12, width: '100%' }} />
              </label>
              <label className="field">
                <span className="m9">Time</span>
                <input className="ni" type="time" value={fuTime} onChange={(event) => setFuTime(event.target.value)} disabled={!write || busy} style={{ height: 36, fontSize: 12, width: '100%' }} />
              </label>
            </div>
            <label className="field">
              <span className="m9">Note</span>
              <textarea
                className="note-area"
                style={{ minHeight: 72 }}
                value={fuNote}
                onChange={(event) => setFuNote(event.target.value)}
                placeholder="What should the assignee cover on this follow-up?"
                disabled={!write || busy}
              />
            </label>
            <div style={{ display: 'flex', gap: 6, marginTop: 9 }}>
              <button type="button" className="btn soft sm" style={{ flex: 1, height: 36, fontSize: 12 }} disabled={busy} onClick={() => setFuOpen(false)}>Cancel</button>
              <button type="button" className="btn pri sm" style={{ flex: 1.4, height: 36, fontSize: 12 }} disabled={!write || busy || !fuDate || !fuTime || !fuNote.trim()} onClick={saveFollowUp}>
                <Glyph n="check" s={14} />{busy ? 'Saving…' : 'Save follow-up'}
              </button>
            </div>
          </>
        )}
      </div>

      <div className="enq-railsec">
        <div className="m9" style={{ marginBottom: 8 }}>Move stage</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
          {STAGES.filter((stage) => stage.k !== lead.stage && stage.k !== 'lost').map((stage) => (
            <button
              key={stage.k}
              type="button"
              disabled={!write}
              onClick={() => askStage(stage)}
              style={{
                display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 8, textAlign: 'left',
                border: pendingStage?.k === stage.k ? '1px solid var(--ink)' : '1px solid rgba(18,18,18,.06)',
                width: '100%', background: pendingStage?.k === stage.k ? 'var(--wash, #FDFAF4)' : '#fff',
              }}
            >
              <span style={{ width: 5, height: 5, borderRadius: 50, background: `var(--${stage.c})` }} />
              <span style={{ fontSize: 11.5, fontWeight: 700 }}>{stage.n}</span>
              <span style={{ marginLeft: 'auto', color: 'var(--muted)' }}><Glyph n="chev" s={12} /></span>
            </button>
          ))}
        </div>
        {lead.stage !== 'lost' ? (
          <button
            type="button"
            disabled={!write}
            onClick={() => askStage(STAGES.find((stage) => stage.k === 'lost'))}
            style={{
              marginTop: 8, display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', borderRadius: 8, textAlign: 'left',
              border: pendingStage?.k === 'lost' ? '1px solid var(--ink)' : '1px solid rgba(18,18,18,.06)',
              width: '100%', background: pendingStage?.k === 'lost' ? 'var(--wash, #FDFAF4)' : '#fff',
            }}
          >
            <span style={{ width: 5, height: 5, borderRadius: 50, background: 'var(--ink)' }} />
            <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--pink-d, #9B1D4A)' }}>Lost</span>
            <span style={{ marginLeft: 'auto', color: 'var(--muted)' }}><Glyph n="chev" s={12} /></span>
          </button>
        ) : null}
        {pendingStage ? (
          <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div className="m9">Note for {pendingStage.n}</div>
            <textarea
              className="note-area"
              style={{ minHeight: 72 }}
              value={stageNote}
              onChange={(event) => setStageNote(event.target.value)}
              placeholder="What changed? Add a short note before moving the stage."
              disabled={!write || busy}
            />
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn soft sm" style={{ flex: 1, height: 36, fontSize: 12 }} disabled={busy} onClick={() => { setPendingStage(null); setStageNote(''); }}>Cancel</button>
              <button type="button" className="btn pri sm" style={{ flex: 1.4, height: 36, fontSize: 12 }} disabled={!write || busy || !stageNote.trim()} onClick={confirmStage}>
                {busy ? 'Saving…' : `Move to ${pendingStage.n}`}
              </button>
            </div>
          </div>
        ) : (
          <div className="p12" style={{ marginTop: 8 }}>Stages other than New need a short note.</div>
        )}
      </div>

      <div className="enq-railsec">
        <div className="m9" style={{ marginBottom: 8 }}>Next steps</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <button type="button" className="btn ghost" style={{ width: '100%', justifyContent: 'flex-start', height: 40, fontSize: 13 }} onClick={() => onOpenCall?.(lead.id)}><Glyph n="phone" s={15} />Open call mode</button>
          <button type="button" className="btn white" style={{ width: '100%', justifyContent: 'flex-start', height: 40, fontSize: 13 }} onClick={() => (write ? setDemoOpen(true) : onNotice('You need write access.'))}><Glyph n="play" s={15} />Book a demo class</button>
          <button type="button" className="btn white" style={{ width: '100%', justifyContent: 'flex-start', height: 40, fontSize: 13 }} onClick={() => navigate('/app/fees')}><Glyph n="wallet" s={15} />Build a fee plan</button>
        </div>
      </div>
      {demoOpen ? <DemoBookDialog lead={lead} write={write} onClose={() => setDemoOpen(false)} onNotice={onNotice} onReload={onReload} /> : null}

      <div className="enq-railsec">
        <div className="m9" style={{ marginBottom: 8 }}>Contact</div>
        {[
          ['Student', lead.phone || '—', 'phone'],
          ['Owner', lead.ownerName || 'Unassigned', 'users'],
        ].map(([name, value, icon]) => (
          <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 0' }}>
            <span style={{ width: 22, height: 22, borderRadius: 6, background: 'var(--wash, #FDFAF4)', display: 'grid', placeItems: 'center', color: 'var(--ink-2)', flex: 'none' }}><Glyph n={icon} s={11} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="p12" style={{ color: 'var(--ink-2)', fontWeight: 700 }}>{name}</div>
              <div style={{ fontSize: 11, fontFamily: 'var(--f-mono)' }}>{value}</div>
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 5, marginTop: 6 }}>
          <button type="button" className="btn soft sm" style={{ flex: 1, height: 34, fontSize: 12 }} onClick={() => onOpenCall?.(lead.id)}><Glyph n="phone" s={13} />Call</button>
          <button type="button" className="btn soft sm" style={{ flex: 1, height: 34, fontSize: 12 }} onClick={() => { const href = waHref(lead.phone); if (!href) return onNotice('No phone on this enquiry.'); window.open(href, '_blank', 'noopener,noreferrer'); }}><Glyph n="chat" s={13} />WhatsApp</button>
        </div>
        <div className="row g8" style={{ marginTop: 14, alignItems: 'center' }}>
          <Ring v={lead.score || 0} s={40} sw={3} c={scoreC(lead.score)}>
            <b style={{ fontSize: 11, color: scoreC(lead.score) }}>{lead.score || 0}</b>
          </Ring>
          <div>
            <div className="m9">Interest</div>
            <b style={{ fontSize: 12, color: scoreC(lead.score) }}>{scoreL(lead.score)}</b>
          </div>
        </div>
      </div>
    </div>
  );
}

export function DeskEnquiries({ query, write, canPrivateNotes = true, onNotice }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('all');
  const [q, setQ] = useState(query || '');
  const [debouncedQ, setDebouncedQ] = useState(query || '');
  const [campaign, setCampaign] = useState('');
  const [campaigns, setCampaigns] = useState([]);
  const [leads, setLeads] = useState([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 25;
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');
  const [adding, setAdding] = useState(false);
  const [tick, setTick] = useState(0);
  const [callLead, setCallLead] = useState(null);

  useEffect(() => { if (query) setQ(query); }, [query]);

  // Debounce search so typing does not fire a heavy /api/leads request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQ(q.trim()), 350);
    return () => clearTimeout(timer);
  }, [q]);

  useEffect(() => {
    setPage(1);
  }, [debouncedQ, campaign, tab]);

  useEffect(() => {
    let stop = false;
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (debouncedQ) params.set('q', debouncedQ);
    if (campaign) params.set('campaign', campaign);
    if (tab === 'new') params.set('stages', 'new,talking');
    else if (tab === 'mine') {
      params.set('excludeLost', '1');
      params.set('mine', '1');
    } else if (tab === 'sla') {
      params.set('excludeLost', '1');
      params.set('due', '1');
    } else {
      params.set('excludeLost', '1');
    }
    api('/api/leads?' + params)
      .then((data) => {
        if (stop) return;
        setLeads(data.leads || []);
        setCampaigns(data.campaigns || []);
        setTotal(Number(data.total) || 0);
        setError('');
      })
      .catch((err) => { if (!stop) setError(err.message); });
    return () => { stop = true; };
  }, [debouncedQ, campaign, tick, page, tab]);

  const list = leads;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const selectedId = id || list[0]?.id || null;

  useEffect(() => {
    if (!selectedId) { setDetail(null); return undefined; }
    let stop = false;
    api('/api/leads/' + selectedId)
      .then((data) => { if (!stop) setDetail(data); })
      .catch((err) => { if (!stop) onNotice(err.message); });
    return () => { stop = true; };
  }, [selectedId, tick, onNotice]);

  useEffect(() => {
    if (!id && list[0]?.id) navigate('/app/enquiries/' + list[0].id, { replace: true });
  }, [id, list, navigate]);

  function select(leadId) {
    navigate('/app/enquiries/' + leadId);
  }

  async function openCall(leadId) {
    if (!leadId) return;
    if (detail?.lead?.id === leadId) {
      setCallLead(detail.lead);
      return;
    }
    try {
      const data = await api('/api/leads/' + leadId);
      setDetail(data);
      setCallLead(data.lead || null);
      navigate('/app/enquiries/' + leadId);
    } catch (err) {
      onNotice(err.message);
    }
  }

  return (
    <div className="enq-shell">
      <div className="dtop coach" style={{ flex: 'none' }}>
        <div>
          <span className="crumb">Admissions workspace</span>
          <h1>Enquiries</h1>
        </div>
        <div className="spacer" />
        {write ? <button type="button" className="btn pri sm" onClick={() => setAdding(true)}>+ Add enquiry</button> : null}
      </div>
      {error ? <div className="dpad"><div className="kpi"><b>{error}</b></div></div> : null}
      <div className="enq-three">
        <div className="enq-col-l">
          <div className="enq-lfilters">
            <div className="enq-ltabs">
              {[['all', 'All'], ['new', 'New'], ['mine', 'Mine'], ['sla', 'SLA']].map(([key, label]) => (
                <button key={key} type="button" className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
                  {label}{tab === key ? <span style={{ opacity: 0.5 }}> {total}</span> : null}
                </button>
              ))}
            </div>
            <div className="enq-search">
              <Glyph n="search" s={13} />
              <input value={q} onChange={(event) => setQ(event.target.value)} placeholder="Name, phone or ID" />
            </div>
            <label className="enq-campaign">
              <span className="m9">Campaign</span>
              <select value={campaign} onChange={(event) => setCampaign(event.target.value)} aria-label="Filter by campaign">
                <option value="">All campaigns</option>
                {campaigns.map((name) => (
                  <option key={name} value={name}>{name}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="enq-lrows">
            {list.map((lead, index) => {
              const due = lead.followUpAt && new Date(lead.followUpAt) <= new Date();
              return (
                <button key={lead.id} type="button" className={'enq-lrow' + (lead.id === selectedId ? ' on' : '')} onClick={() => select(lead.id)}>
                  <div className="top2">
                    <Av ini={initials(lead.name)} s={30} i={index} />
                    <div className="nm trunc">{lead.name}</div>
                  </div>
                  <div className="sub">
                    <span className="trunc" style={{ maxWidth: 150 }}>{SOURCE_NAME[lead.source] || lead.source}</span>
                    {lead.budget ? <><span className="dotsep" /><span>{lead.budget}</span></> : null}
                  </div>
                  <div className="prev">{lead.need || lead.sourceDetail || lead.phone || '—'}</div>
                  <div style={{ display: 'flex', gap: 5, marginTop: 7, alignItems: 'center' }}>
                    <StageTag stageKey={lead.stage} sm />
                    {due ? <span className="sla late">Due</span> : null}
                  </div>
                  {lead.score ? (
                    <span className="lring">
                      <Ring v={lead.score} s={26} sw={2.6} c={scoreC(lead.score)}>
                        <span style={{ fontSize: 8, fontFamily: 'var(--f-mono)' }}>{lead.score}</span>
                      </Ring>
                    </span>
                  ) : null}
                </button>
              );
            })}
            {!list.length ? (
              <div className="enq-empty">
                <span className="ic"><Glyph n="inbox" s={18} /></span>
                <b>Nothing here</b>
                <p>No enquiries match this filter. Try All.</p>
              </div>
            ) : null}
          </div>
          {total > pageSize ? (
            <div className="enq-pager">
              <button type="button" className="btn soft xs" disabled={page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))}>Prev</button>
              <span className="m9">{from}–{to} of {total}</span>
              <button type="button" className="btn soft xs" disabled={page >= pageCount} onClick={() => setPage((n) => Math.min(pageCount, n + 1))}>Next</button>
            </div>
          ) : total > 0 ? (
            <div className="enq-pager">
              <span className="m9">{total} enquir{total === 1 ? 'y' : 'ies'}</span>
            </div>
          ) : null}
        </div>
        <StudentDetail
          detail={detail}
          write={write}
          canPrivateNotes={canPrivateNotes}
          onNotice={onNotice}
          onReload={() => setTick((n) => n + 1)}
          onOpenCall={openCall}
        />
        <RightRail
          detail={detail}
          write={write}
          onNotice={onNotice}
          onReload={() => setTick((n) => n + 1)}
          onOpenCall={openCall}
        />
      </div>
      {adding ? <LeadForm onClose={() => setAdding(false)} onSaved={() => { setAdding(false); onNotice('Enquiry saved.'); setTick((n) => n + 1); }} /> : null}
      {callLead ? (
        <CallMode
          lead={callLead}
          write={write}
          queueIds={list.map((lead) => lead.id)}
          priorCalls={(detail?.lead?.id === callLead.id ? (detail.events || []) : []).filter((event) => event.type === 'call').length}
          savedChecks={(() => {
            const events = detail?.lead?.id === callLead.id ? (detail.events || []) : [];
            const latest = events.find((event) => event.type === 'call' && Array.isArray(event.meta?.scriptChecks) && event.meta.scriptChecks.length);
            return latest?.meta?.scriptChecks || [];
          })()}
          savedNotes={(() => {
            const events = detail?.lead?.id === callLead.id ? (detail.events || []) : [];
            return events
              .filter((event) => event.type === 'call' && event.meta?.note)
              .slice()
              .reverse()
              .flatMap((event) => String(event.meta.note)
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)
                .map((text, idx) => ({ id: `${event.id}-${idx}`, text, createdAt: event.createdAt })));
          })()}
          onClose={() => setCallLead(null)}
          onNotice={onNotice}
          onSaved={async (nextId) => {
            setTick((n) => n + 1);
            if (nextId) {
              navigate('/app/enquiries/' + nextId);
              try {
                const data = await api('/api/leads/' + nextId);
                setDetail(data);
                setCallLead(data.lead || null);
              } catch (err) {
                onNotice(err.message);
                setCallLead(null);
              }
            } else {
              setCallLead(null);
            }
          }}
        />
      ) : null}
    </div>
  );
}

export function DeskLeads(props) {
  return <DeskEnquiries {...props} />;
}

export function DeskLead(props) {
  return <DeskEnquiries {...props} />;
}
