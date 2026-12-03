import { useEffect, useMemo, useRef, useState } from 'react';
import { CALL_DISPOSITIONS, renderScriptSteps, stepSubfields } from './shared/index.js';
import { api } from './api.js';
import { Av, Glyph } from './ui.jsx';

const STAGES = [
  { k: 'new', n: 'New' },
  { k: 'talking', n: 'Talking' },
  { k: 'visit', n: 'Visit booked' },
  { k: 'visited', n: 'Visited' },
  { k: 'negotiation', n: 'Negotiation' },
  { k: 'won', n: 'Won' },
  { k: 'lost', n: 'Lost' },
];

const SOURCE_NAME = {
  manual: 'Manual', 'walk-in': 'Walk-in', referral: 'Referral', call: 'Call', portal: 'Portal',
  instagram: 'Instagram', facebook: 'Facebook', whatsapp: 'WhatsApp', meta: 'Meta lead ad',
  google: 'Google Business', sheets: 'Google Sheet', youtube: 'YouTube', public_site: 'Website',
};

const NOTE_CHIPS = ['Wants morning batch', 'Parent will call back', 'Fee is the blocker', 'Booked campus visit', 'Comparing 2 institutes', 'Needs scholarship'];

function initials(name = '') {
  return String(name).split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase() || '•';
}

function phoneHref(phone) {
  const raw = String(phone || '').replace(/\s/g, '');
  return raw ? `tel:${raw}` : '';
}

function toneFor(label) {
  const text = String(label || '').toLowerCase();
  if (/interest|want|need|exam|year|target/.test(text)) return 'vio';
  if (/context|class|grade|board|score|school|city|student|name|weak|language|today|confirm|speak/.test(text)) return 'sky';
  if (/course|mode|batch|timing|seat|start|fit/.test(text)) return 'mint';
  return 'sun';
}

function sheetFields(lead) {
  return Array.isArray(lead?.fields) ? lead.fields.filter((field) => field && field.label) : [];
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

function agoShort(value) {
  if (!value) return '';
  const mins = Math.max(1, Math.round((Date.now() - new Date(value).getTime()) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 48) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

function followUpIso(key) {
  const date = new Date();
  if (key === 'today') {
    date.setHours(17, 0, 0, 0);
  } else if (key === 'tomorrow') {
    date.setDate(date.getDate() + 1);
    date.setHours(11, 0, 0, 0);
  } else if (key === '2d') {
    date.setDate(date.getDate() + 2);
    date.setHours(11, 0, 0, 0);
  } else {
    date.setDate(date.getDate() + 7);
    date.setHours(11, 0, 0, 0);
  }
  return date.toISOString();
}

export function CallMode({ lead, write, onClose, onNotice, onSaved, queueIds = [], priorCalls = 0, savedChecks = [], savedNotes = [] }) {
  const [dispo, setDispo] = useState('');
  const [note, setNote] = useState('');
  const [notesList, setNotesList] = useState([]);
  const [checks, setChecks] = useState({});
  const [secs, setSecs] = useState(0);
  const [stage, setStage] = useState('');
  const [fu, setFu] = useState('tomorrow');
  const [steps, setSteps] = useState([]);
  const [scriptTitle, setScriptTitle] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const discoveryRef = useRef(null);
  const notesListRef = useRef(null);
  const initialChecksRef = useRef('{}');

  useEffect(() => {
    setDispo('');
    setNote('');
    setNotesList([]);
    setChecks({});
    initialChecksRef.current = '{}';
    setSecs(0);
    setStage('');
    setFu('tomorrow');
    setConfirm(false);
    const timer = setInterval(() => setSecs((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [lead?.id]);

  useEffect(() => {
    if (!notesList.length) return;
    notesListRef.current?.lastElementChild?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [notesList.length]);

  useEffect(() => {
    let stop = false;
    const campaign = lead?.sourceDetail || '';
    api(`/api/call-scripts/for?campaign=${encodeURIComponent(campaign)}`)
      .then((data) => {
        if (stop) return;
        if (data.script && !data.script.fallback && data.script.steps?.length) {
          setScriptTitle(data.script.title || 'Discovery — ask these, in this order');
          setSteps(data.script.steps);
          // Reopen with the last marks + answers (matched by question heading).
          if (savedChecks?.length) {
            const byLabel = new Map(savedChecks.filter((item) => item?.label).map((item) => [String(item.label), item]));
            const restored = {};
            data.script.steps.forEach((step, index) => {
              const item = byLabel.get(step.label) || savedChecks[index];
              if (!item?.mark) return;
              const texts = {};
              if (Array.isArray(item.fields)) {
                for (const field of item.fields) {
                  if (field?.label) texts[field.label] = field.value || '';
                }
              }
              restored[index] = { mark: item.mark, text: item.answer || '', texts };
            });
            setChecks(restored);
            initialChecksRef.current = JSON.stringify(restored);
          }
        } else {
          setScriptTitle('');
          setSteps([]);
        }
      })
      .catch(() => {
        if (!stop) {
          setScriptTitle('');
          setSteps([]);
        }
      });
    return () => { stop = true; };
  }, [lead?.id, lead?.sourceDetail]);

  useEffect(() => {
    if (!lead) return undefined;
    const onKey = (event) => {
      const tag = String(event.target?.tagName || '').toLowerCase();
      if (tag === 'textarea' || tag === 'input' || tag === 'select' || event.target?.isContentEditable) return;
      const match = CALL_DISPOSITIONS.find((item) => item.keys === event.key);
      if (match) setDispo(match.k);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lead?.id]);

  const stageName = STAGES.find((item) => item.k === lead?.stage)?.n || lead?.stage;
  const renderedSteps = useMemo(() => {
    return renderScriptSteps(steps, lead, stageName);
  }, [steps, lead]);

  const fieldHints = useMemo(() => {
    const hints = {};
    steps.forEach((step, index) => {
      for (const field of stepSubfields(step)) {
        if (!field.token) continue;
        hints[`${index}:${field.label}`] = renderScriptSteps([{ label: field.label, text: `{${field.token}}` }], lead, stageName)[0]?.text || '';
      }
    });
    return hints;
  }, [steps, lead]);

  const profile = useMemo(() => {
    const fields = sheetFields(lead);
    const parentName = pickField(fields, 'parent name', 'father', 'mother', 'guardian', 'parent');
    const parentPhone = pickField(fields, 'parent phone', 'parent mobile', 'guardian phone');
    const cls = pickField(fields, 'class', 'grade', 'standard', 'year');
    const board = pickField(fields, 'board', 'stream', 'school');
    const course = lead?.propertyName
      || pickField(fields, 'course', 'programme', 'program', 'batch')
      || lead?.need
      || '—';
    const plan = pickField(fields, 'plan', 'emi', 'payment') || lead?.budget || '';
    const objection = pickField(fields, 'objection', 'blocker', 'concern', 'hesitation');
    const subtitle = [cls, board].filter(Boolean).join(' · ')
      || STAGES.find((item) => item.k === lead?.stage)?.n
      || lead?.stage
      || '';
    return {
      fields,
      parentName,
      parentPhone,
      course,
      plan,
      objection,
      subtitle,
      asked: lead?.need || pickField(fields, 'need', 'looking', 'interest', 'requirement') || '—',
    };
  }, [lead]);

  if (!lead) return null;

  const mm = String(Math.floor(secs / 60)).padStart(2, '0');
  const ss = String(secs % 60).padStart(2, '0');
  const dirty = Boolean(dispo || note.trim() || notesList.length || stage || secs > 5 || JSON.stringify(checks) !== initialChecksRef.current);
  const combinedNote = [...notesList, note.trim()].filter(Boolean).join('\n');
  const queue = (queueIds || []).filter(Boolean);
  const idx = queue.findIndex((id) => id === lead.id);
  const nextId = queue.length > 1 ? queue[(Math.max(idx, 0) + 1) % queue.length] : null;
  const channel = lead.sourceDetail || SOURCE_NAME[lead.source] || lead.source || 'Enquiry';
  const attemptLabel = priorCalls > 0 ? `attempt ${priorCalls + 1}` : 'attempt 1';
  const touched = agoShort(lead.lastActivityAt);

  function tryClose() {
    if (dirty) setConfirm(true);
    else onClose?.();
  }

  function addNote() {
    const text = note.trim();
    if (!text) return onNotice?.('Write a note first.');
    setNotesList((list) => [...list, text]);
    setNote('');
    onNotice?.('Note added below the script.');
  }

  async function save(nextLeadId) {
    if (!write) return onNotice?.('You need write access.');
    setBusy(true);
    try {
      const match = CALL_DISPOSITIONS.find((item) => item.k === dispo);
      const disposition = match?.n || dispo;
      await api(`/api/leads/${lead.id}/calls`, {
        method: 'POST',
        body: {
          disposition,
          dispositionKey: match?.k || undefined,
          note: combinedNote,
          durationSec: secs,
          stage: stage || undefined,
          stageNote: combinedNote || undefined,
          followUpAt: followUpIso(fu),
          followUpNote: combinedNote || disposition || undefined,
          scriptChecks: renderedSteps.map((step, index) => {
            const check = checks[index] || {};
            const fields = stepSubfields(steps[index])
              .map((field) => ({ label: field.label, value: check.texts?.[field.label] || '' }))
              .filter((field) => field.value);
            const answer = check.text?.trim() || fields.map((field) => `${field.label}: ${field.value}`).join(' · ');
            return {
              label: step.label || `Step ${index + 1}`,
              mark: check.mark || '',
              answer,
              fields,
            };
          }).filter((item) => item.mark),
        },
      });
      onNotice?.(`Call logged · ${disposition || 'note saved'}`);
      onSaved?.(nextLeadId || null);
    } catch (error) {
      onNotice?.(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cm-scrim" role="dialog" aria-modal="true">
      <div className="cm-shell">
        <div className="cm-top">
          <span className="cm-timer"><i />Recording {mm}:{ss}</span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14.5, fontWeight: 800 }}>Call mode · one student at a time</div>
            <div className="tiny">{String(lead.id).slice(0, 8)} · {attemptLabel} · {channel}</div>
          </div>
          <button
            type="button"
            className="btn sm soft"
            onClick={() => {
              if (!renderedSteps.length) return onNotice?.('No script set for this campaign. Ask your admin to add one from the Scripts panel.');
              discoveryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              onNotice?.(scriptTitle || 'Discovery script');
            }}
          >
            Script
          </button>
          <button type="button" className="btn icon soft" onClick={tryClose} aria-label="Close"><Glyph n="x" s={14} /></button>
        </div>

        <div className="cm-body">
          <div className="cm-left">
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <Av ini={initials(lead.name)} s={50} i={1} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-.02em' }} className="trunc">{lead.name}</div>
                {profile.subtitle ? <div className="tiny">{profile.subtitle}</div> : null}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 14 }}>
              <button
                type="button"
                className="cm-phone-link num"
                onClick={() => {
                  const href = phoneHref(lead.phone);
                  if (!href) return onNotice?.('No phone on this enquiry.');
                  window.location.href = href;
                }}
              >
                {lead.phone || 'No phone'}
              </button>
              {profile.parentName || profile.parentPhone ? (
                <div className="num" style={{ fontSize: 11.5, color: 'var(--muted)' }}>
                  {[profile.parentName, profile.parentPhone].filter(Boolean).join(' · ')}
                </div>
              ) : null}
            </div>

            <div className="hr" />
            <div className="mono" style={{ marginBottom: 7 }}>Course interest</div>
            <div style={{ fontSize: 14.5, fontWeight: 700, lineHeight: 1.45 }}>{profile.course}</div>
            {(profile.plan || lead.budget) ? (
              <div className="tiny" style={{ marginTop: 3 }}>
                {[profile.plan, lead.budget && profile.plan !== lead.budget ? `budget ${lead.budget}` : null].filter(Boolean).join(' · ')}
              </div>
            ) : null}

            <div className="hr" />
            <div className="mono" style={{ marginBottom: 7 }}>They asked about</div>
            <div className="small" style={{ lineHeight: 1.55 }}>{profile.asked}</div>

            {profile.objection ? (
              <div style={{ marginTop: 10 }}>
                <div className="mono" style={{ marginBottom: 6 }}>Known objection</div>
                <span className="tag pink"><i />{profile.objection}</span>
              </div>
            ) : null}

            <div className="hr" />
            <div className="mono" style={{ marginBottom: 7 }}>History</div>
            <div className="small">
              {priorCalls} prior attempt{priorCalls === 1 ? '' : 's'}
              {touched ? ` · last touched ${touched}` : ''}
            </div>
          </div>

          <div className="cm-mid">
            <div className="cm-mid-scroll">
            <div ref={discoveryRef}>
              <div className="mono" style={{ marginBottom: 7 }}>
                {scriptTitle?.toLowerCase().includes('discovery')
                  ? 'Discovery — ask these, in this order'
                  : scriptTitle || 'Discovery — ask these, in this order'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {renderedSteps.map((step, index) => {
                  const check = checks[index] || {};
                  const needsText = check.mark === 'answer' || check.mark === 'wrong';
                  const subs = stepSubfields(steps[index]);
                  return (
                    <div className={'cm-ask' + (check.mark ? ` is-${check.mark}` : '')} key={`${step.label}-${index}`}>
                      <span className="n">{index + 1}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="cm-ask-k">{step.label || `Step ${index + 1}`}</div>
                        <p>{step.text || '—'}</p>
                        <div className="cm-marks">
                          {[
                            ['right', 'Right'],
                            ['answer', 'Ans'],
                            ['wrong', 'Wrong'],
                          ].map(([mark, label]) => (
                            <button
                              key={mark}
                              type="button"
                              className={check.mark === mark ? 'on' : ''}
                              title={label}
                              aria-label={label}
                              aria-pressed={check.mark === mark}
                              onClick={() => setChecks((current) => ({
                                ...current,
                                [index]: { mark, text: current[index]?.text || '', texts: current[index]?.texts || {} },
                              }))}
                            >
                              {mark === 'right' ? <Glyph n="check" s={14} />
                                : mark === 'wrong' ? <Glyph n="x" s={14} />
                                : label}
                            </button>
                          ))}
                        </div>
                        {needsText && subs.length ? (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10 }}>
                            {subs.map((field) => (
                              <label className="cm-subfield" key={field.label}>
                                <span>{field.label}</span>
                                <input
                                  className="cm-mark-input"
                                  value={check.texts?.[field.label] || ''}
                                  placeholder={check.mark === 'wrong' ? `Correct ${field.label.toLowerCase()}` : (fieldHints[`${index}:${field.label}`] || `Write ${field.label.toLowerCase()}`)}
                                  onChange={(event) => setChecks((current) => ({
                                    ...current,
                                    [index]: {
                                      mark: current[index]?.mark || 'answer',
                                      text: current[index]?.text || '',
                                      texts: { ...(current[index]?.texts || {}), [field.label]: event.target.value },
                                    },
                                  }))}
                                />
                              </label>
                            ))}
                          </div>
                        ) : needsText ? (
                          <input
                            className="cm-mark-input"
                            value={check.text || ''}
                            placeholder={check.mark === 'wrong' ? 'Write the correct answer' : 'Write the answer'}
                            onChange={(event) => setChecks((current) => ({
                              ...current,
                              [index]: { mark: current[index]?.mark || 'answer', text: event.target.value, texts: current[index]?.texts || {} },
                            }))}
                          />
                        ) : null}
                      </div>
                    </div>
                  );
                })}
                {!renderedSteps.length ? <div className="cm-no-script">No script set for this campaign. Your admin can add one from the Scripts panel.</div> : null}
              </div>
            </div>

            {savedChecks.length ? (
              <div>
                <div className="mono" style={{ marginBottom: 8 }}>Call answers · last call</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {savedChecks.map((item, index) => {
                    const rows = Array.isArray(item.fields) && item.fields.length
                      ? item.fields.filter((field) => field?.value)
                      : [];
                    return (
                      <div className={'cm-answer-card ' + toneFor(item.label)} key={`${item.label}-${index}`}>
                        <div className="cm-answer-h">
                          <b>{item.label || `Step ${index + 1}`}</b>
                          <span className="mark">{item.mark}</span>
                        </div>
                        <div className="cm-answer-b">
                          {rows.length ? (
                            <div className="cm-answer-grid">
                              {rows.map((field) => (
                                <div key={field.label}><span className="k">{field.label}</span><span className="v">{field.value}</span></div>
                              ))}
                            </div>
                          ) : (
                            <p>{item.answer || '✓ Correct as asked'}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {(savedNotes.length || notesList.length) ? (
              <div>
                <div className="mono" style={{ marginBottom: 8 }}>Added notes</div>
                <div ref={notesListRef} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {savedNotes.map((item, index) => (
                    <div className="cm-added-note" key={item.id || `saved-${index}`}>
                      <span className="n">{index + 1}</span>
                      <p>{item.text}</p>
                      {item.createdAt ? <span className="tiny" style={{ flex: 'none' }}>{agoShort(item.createdAt)}</span> : null}
                    </div>
                  ))}
                  {notesList.map((item, index) => (
                    <div className="cm-added-note" key={`${index}-${item.slice(0, 24)}`}>
                      <span className="n">{savedNotes.length + index + 1}</span>
                      <p>{item}</p>
                      <button
                        type="button"
                        className="cm-added-del"
                        aria-label="Remove note"
                        onClick={() => setNotesList((list) => list.filter((_, i) => i !== index))}
                      >
                        <Glyph n="x" s={13} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            </div>

            <div className="cm-notes">
              <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 9 }}>
                <span className="mono">Call notes</span>
                <div style={{ flex: 1 }} />
                <span className="tiny">⌘↵ to save</span>
              </div>
              <textarea
                className="note-area"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="What did they tell you? What did you promise? What is the real blocker?"
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 10 }}>
                <button type="button" className="btn pri sm" onClick={addNote} disabled={!note.trim()}>
                  <Glyph n="send" s={13} />Send note
                </button>
                <span className="tiny">Adds a row below the script — saved with Save at the end.</span>
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                {NOTE_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="chipx"
                    onClick={() => setNote((value) => `${value ? `${value} ` : ''}${chip}. `)}
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="cm-right">
            <div className="mono" style={{ marginBottom: 9 }}>Disposition</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {CALL_DISPOSITIONS.map((item) => (
                <button
                  key={item.k}
                  type="button"
                  className={'disp' + (dispo === item.k ? ' on' : '')}
                  onClick={() => {
                    setDispo(item.k);
                    setNote((value) => {
                      if (value.includes(item.n)) return value;
                      return `${value.trim()}${value.trim() ? ' ' : ''}${item.n}. `;
                    });
                  }}
                >
                  <span className="k">{item.keys}</span>{item.n}
                  {dispo === item.k ? <span style={{ marginLeft: 'auto', width: 12 }}><Glyph n="check" s={12} /></span> : null}
                </button>
              ))}
            </div>

            <div style={{ marginTop: 16 }}>
              <div className="mono" style={{ marginBottom: 8 }}>Move stage to</div>
              <select className="cm-select" value={stage} onChange={(event) => setStage(event.target.value)}>
                <option value="">Keep at {STAGES.find((item) => item.k === lead.stage)?.n || lead.stage}</option>
                {STAGES.filter((item) => item.k !== lead.stage).map((item) => (
                  <option key={item.k} value={item.k}>{item.n}</option>
                ))}
              </select>
              <select className="cm-select" style={{ marginTop: 6 }} value={fu} onChange={(event) => setFu(event.target.value)}>
                <option value="today">Follow up today</option>
                <option value="tomorrow">Follow up tomorrow</option>
                <option value="2d">Follow up in 2 days</option>
                <option value="week">Follow up next week</option>
              </select>
            </div>

            <div className="cm-save-note">
              <div className="tiny" style={{ lineHeight: 1.5 }}>
                Saving writes a timeline entry, a recording link, the disposition and the next follow-up on this student.
              </div>
            </div>

            <div className="cm-actions">
              <button type="button" className="btn pri" style={{ width: '100%' }} disabled={busy || !write} onClick={() => save(nextId)}>
                <Glyph n="check" s={15} />Save &amp; next student
              </button>
              <button type="button" className="btn ink" style={{ width: '100%' }} disabled={busy || !write} onClick={() => save(null)}>
                Save &amp; close
              </button>
            </div>
          </div>
        </div>
      </div>

      {confirm ? (
        <div className="cm-confirm">
          <div className="cm-confirm-card">
            <b>Log this call?</b>
            <p className="p12">Disposition, note and stage change are not saved yet.</p>
            <div className="row g8" style={{ marginTop: 12 }}>
              <button type="button" className="btn soft sm" style={{ flex: 1 }} onClick={() => { setConfirm(false); onClose?.(); }}>Discard</button>
              <button type="button" className="btn pri sm" style={{ flex: 1.3 }} disabled={busy || !write} onClick={() => { setConfirm(false); save(null); }}>Save &amp; close</button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
