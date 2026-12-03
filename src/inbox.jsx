import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { io } from 'socket.io-client';
import { api, apiOrigin, tokens } from './api.js';
import { useSession } from './session.jsx';
import { Av, Dialog, Glyph, Pi, PLAT_N, Ring, StatusTag, scoreC, scoreL } from './ui.jsx';

const FILTERS = [
  ['all', 'All'],
  ['handoff', 'Needs you'],
  ['dm', 'DMs'],
  ['comment', 'Comments'],
];

const CHANNELS = [
  ['instagram', 'oauth'],
  ['facebook', 'oauth'],
  ['whatsapp', 'oauth'],
  ['youtube', 'oauth'],
  ['google', 'oauth'],
  ['telegram', 'telegram'],
];

function when(value) {
  if (!value) return '';
  return new Date(value).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

function initials(name) {
  return String(name || '?').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function channelWord(connection) {
  if (!connection?.configured && connection?.platform !== 'whatsapp' && connection?.platform !== 'telegram') return 'Not configured';
  if (connection?.status === 'on') return 'On';
  if (connection?.status === 'connecting') return 'Not live';
  if (connection?.status === 'error') return 'Error';
  return 'Off';
}

export function DeskInbox({ write, onNotice, query, setQuery }) {
  const { user } = useSession();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState('all');
  const [threads, setThreads] = useState([]);
  const [handoffCount, setHandoffCount] = useState(0);
  const [detail, setDetail] = useState(null);
  const [connections, setConnections] = useState([]);
  const [showThread, setShowThread] = useState(false);
  const [channelsOpen, setChannelsOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const selected = params.get('thread') || '';

  async function loadList(nextFilter = filter) {
    const data = await api(`/api/threads?filter=${nextFilter}`);
    setThreads(data.threads || []);
    setHandoffCount(data.handoffCount || 0);
    return data;
  }

  async function loadDetail(threadId) {
    if (!threadId) {
      setDetail(null);
      return;
    }
    const data = await api(`/api/threads/${threadId}`);
    setDetail(data);
  }

  useEffect(() => {
    let stop = false;
    loadList().catch((error) => { if (!stop) onNotice(error.message); });
    api('/api/connections').then((data) => { if (!stop) setConnections(data.connections || []); }).catch(() => {});
    const conversions = params.get('conversions');
    if (conversions === 'connected') onNotice('Meta Conversions connected. Open Channels → paste a Test event code (optional) → Send test Lead.');
    if (conversions === 'pick') {
      onNotice('Open Channels → pick your Pixel, or paste the Dataset ID from Events Manager.');
      setChannelsOpen(true);
    }
    if (conversions === 'error') {
      onNotice('Open Channels and paste the Dataset ID from Events Manager (under the Pixel name).');
      setChannelsOpen(true);
    }
    if (conversions) {
      const next = new URLSearchParams(params);
      next.delete('conversions');
      setParams(next, { replace: true });
    }
    return () => { stop = true; };
  }, [filter]);

  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return undefined;
    }
    let stop = false;
    loadDetail(selected).catch((error) => { if (!stop) onNotice(error.message); });
    return () => { stop = true; };
  }, [selected]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadList().catch(() => {});
      if (selected) loadDetail(selected).catch(() => {});
    }, 12000);
    const socket = io(apiOrigin() || undefined, { auth: { token: tokens().access }, transports: ['websocket'] });
    socket.on('inbox', () => {
      loadList().catch(() => {});
      if (selected) loadDetail(selected).catch(() => {});
    });
    return () => {
      clearInterval(timer);
      socket.close();
    };
  }, [filter, selected]);

  function openThread(id) {
    setParams({ thread: id });
    setShowThread(true);
  }

  async function act(path, options, success) {
    setBusy(true);
    try {
      const data = await api(path, options);
      if (data.thread) setDetail(data);
      if (data.connection || data.connections) {
        const next = await api('/api/connections');
        setConnections(next.connections || []);
      }
      await loadList();
      if (success) onNotice(success(data));
      return data;
    } catch (error) {
      onNotice(error.message);
      return null;
    } finally {
      setBusy(false);
    }
  }

  const thread = detail?.thread;
  const mine = thread?.assigneeUserId === user.id;

  return (
    <>
      <div className="dtop">
        <h1>Inbox</h1>
        <div className="row g6 wrap">
          {FILTERS.map(([id, label]) => (
            <button key={id} className={'chip' + (filter === id ? ' on' : '')} onClick={() => setFilter(id)}>
              {label}{id === 'handoff' ? ` · ${handoffCount}` : ''}
            </button>
          ))}
          <button className="chip" onClick={() => setChannelsOpen(true)}>Channels</button>
          {write ? <button className="btn ink xs" onClick={() => setLogOpen(true)}>Log a conversation</button> : null}
        </div>
        <form className="dsearch" onSubmit={(event) => { event.preventDefault(); navigate('/app/enquiries'); }}>
          <Glyph n="search" s={16} />
          <input aria-label="Search enquiries" placeholder="Search enquiries…" value={query} onChange={(event) => { setQuery(event.target.value); navigate('/app/enquiries'); }} />
        </form>
      </div>
      <div className={'three' + (showThread ? ' show-thread' : '')}>
        <div className="pane-l stack g4">
          {threads.length === 0 ? <p className="p" style={{ padding: 16 }}>No conversations yet. Log one here, or connect a channel. Nothing is delivered until that channel is on.</p> : null}
          {threads.map((item) => (
            <button key={item.id} className={'trow' + (item.id === thread?.id ? ' on' : '')} onClick={() => openThread(item.id)}>
              <Pi k={item.platform} s={36} />
              <div className="grow stack g4">
                <div className="row between"><b style={{ fontSize: 13 }}>{item.contactName}</b><span className="m9">{when(item.lastActivityAt)}</span></div>
                <div className="p12" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.preview}</div>
                <div><StatusTag status={item.status} /></div>
              </div>
            </button>
          ))}
        </div>
        <div className="pane-c">
          {thread ? (
            <>
              <div className="row g10" style={{ padding: '14px 20px', borderBottom: '1px solid var(--line)', flexWrap: 'wrap' }}>
                <button className="btn soft xs back-thread" onClick={() => setShowThread(false)}>Back</button>
                <Av ini={initials(thread.contactName)} s={38} k={thread.platform} />
                <div className="grow"><b>{thread.contactName}</b><div className="m9">{PLAT_N[thread.platform]} · {thread.kind}</div></div>
                <span className={'tag ' + (mine ? 'or' : 'sky')}>{mine ? 'You have it' : 'Replies off'}</span>
                {write ? (
                  <button className="btn ink xs" disabled={busy} onClick={() => act(`/api/threads/${thread.id}`, { method: 'PATCH', body: { action: mine ? 'handback' : 'takeover' } }, () => (mine ? 'Handed back. Automatic replies stay off.' : 'You have this conversation. Automatic replies stay off.'))}>
                    {mine ? 'Hand back' : 'Take over'}
                  </button>
                ) : null}
              </div>
              <div className="stack g8" style={{ flex: 1, padding: 20, overflowY: 'auto', background: 'var(--paper)' }}>
                <div className="sys">Automatic replies are off. A reply is marked sent only after the channel accepts it.</div>
                {detail.messages.map((message) => (
                  <div key={message.id} className={'bub' + (message.author === 'agent' ? ' me' : message.author === 'ai' ? ' ai' : '')}>
                    {message.body}
                    <small>{when(message.createdAt)}{message.delivery === 'not_delivered' ? ' · Not delivered' : message.delivery === 'failed' ? ` · Not sent${message.errorMessage ? ` · ${message.errorMessage}` : ''}` : message.delivery === 'sent' ? ' · Sent' : ''}</small>
                  </div>
                ))}
              </div>
              <div className="row g8 wrap" style={{ padding: '12px 20px', borderTop: '1px solid var(--line)' }}>
                <div className="row g6" style={{ width: '100%' }}>
                  <button className="chip" disabled={!write} onClick={() => setShareOpen(true)}><Glyph n="building" s={14} />Share property</button>
                  <button className="chip" onClick={() => onNotice('Suggest reply stays off with the assistant. No message was written.')}><Glyph n="spark" s={14} />Suggest reply</button>
                  <button className="chip" onClick={() => (detail.lead ? navigate(`/app/enquiries/${detail.lead.id}`) : onNotice('No enquiry is linked, so there is no visit to book. No message was sent.'))}><Glyph n="cal" s={14} />Book visit</button>
                </div>
                <input className="ni grow" style={{ borderRadius: 99 }} placeholder="Write a reply…" value={text} disabled={!write || busy} onChange={(event) => setText(event.target.value)} />
                <button className="btn pri" style={{ width: 44, height: 44, padding: 12 }} aria-label="Send" disabled={!write || busy || !text.trim()} onClick={() => {
                  const body = text.trim();
                  setText('');
                  act(`/api/threads/${thread.id}/messages`, { method: 'POST', body: { body } }, (data) => {
                    const sent = data.messages?.some((item) => item.body === body && item.delivery === 'sent');
                    const failed = data.messages?.find((item) => item.body === body && item.delivery === 'failed');
                    if (sent) return `Sent on ${PLAT_N[thread.platform]}.`;
                    if (failed) return failed.errorMessage || `Saved in HISYNC. ${PLAT_N[thread.platform]} did not accept it.`;
                    return `Saved in HISYNC. It was not delivered to ${PLAT_N[thread.platform]}.`;
                  });
                }}><Glyph n="send" /></button>
              </div>
            </>
          ) : <p className="p" style={{ padding: 24 }}>Open a conversation. Automatic replies are off.</p>}
        </div>
        <aside className="pane-r stack g12">
          {thread && detail?.lead ? (
            <>
              <div className="row g10"><Av ini={initials(detail.lead.name)} s={48} /><div><b style={{ fontSize: 15 }}>{detail.lead.name}</b><div className="p12">{detail.lead.source}</div></div></div>
              <div className="card row g12"><Ring v={detail.lead.score || 0} s={60} sw={6} c={scoreC(detail.lead.score || 0)}><b>{detail.lead.score || 0}</b></Ring><div><div className="m9">Interest</div><b style={{ color: scoreC(detail.lead.score || 0) }}>{scoreL(detail.lead.score || 0)}</b></div></div>
              <div className="list">
                {(Array.isArray(detail.lead.fields) && detail.lead.fields.length
                  ? detail.lead.fields.map((field) => [field.label, field.value || '—'])
                  : [['Need', detail.lead.need || '—'], ['Budget', detail.lead.budget || '—'], ['Property', detail.lead.propertyName || '—'], ['Visit', detail.lead.visitAt ? when(detail.lead.visitAt) : '—']]
                ).map(([label, value], index) => (
                  <div key={`${label}-${index}`} className="li" style={{ minHeight: 42 }}><span className="p12 grow">{label}</span><b style={{ fontSize: 12.5 }}>{value}</b></div>
                ))}
              </div>
            </>
          ) : <p className="p">{thread ? 'No enquiry is linked to this conversation.' : 'No conversation is open.'}</p>}
          {thread && write ? <Assignee thread={thread} busy={busy} onAssign={(assigneeUserId) => act(`/api/threads/${thread.id}`, { method: 'PATCH', body: { assigneeUserId } }, () => 'Assignment saved in this workspace.')} /> : null}
        </aside>
      </div>
      {channelsOpen ? <Channels connections={connections} write={write} busy={busy} onClose={() => setChannelsOpen(false)} onAct={act} /> : null}
      {logOpen ? <LogDialog busy={busy} onClose={() => setLogOpen(false)} onSave={async (input) => {
        const data = await act('/api/threads', { method: 'POST', body: input }, () => 'Saved in HISYNC. Nothing was sent to the channel.');
        if (data?.thread) openThread(data.thread.id);
        if (data) setLogOpen(false);
      }} /> : null}
      {shareOpen && thread ? <ShareDialog onClose={() => setShareOpen(false)} onPick={(name) => {
        setShareOpen(false);
        act(`/api/threads/${thread.id}/messages`, { method: 'POST', body: { body: `Property card saved in HISYNC: ${name}. It was not sent.` } }, () => `${name} was saved on this conversation. It was not sent.`);
      }} /> : null}
    </>
  );
}

function Assignee({ thread, busy, onAssign }) {
  const [members, setMembers] = useState([]);
  useEffect(() => {
    api('/api/members').then((data) => setMembers(data.members || [])).catch(() => {});
  }, []);
  return (
    <label className="stack g4">
      <span className="m9">Assigned to</span>
      <select className="ni" disabled={busy} value={thread.assigneeUserId || ''} onChange={(event) => onAssign(event.target.value)}>
        <option value="">Unassigned</option>
        {members.map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
      </select>
    </label>
  );
}

function Channels({ connections, write, busy, onClose, onAct }) {
  const [telegramToken, setTelegramToken] = useState('');
  const [conversions, setConversions] = useState(null);
  const [leadAds, setLeadAds] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [testCode, setTestCode] = useState('');
  const [pixelId, setPixelId] = useState('');
  const metaOn = connections.some((item) => ['facebook', 'instagram'].includes(item.platform) && item.status === 'on');

  useEffect(() => {
    let stop = false;
    api('/api/conversions').then((data) => {
      if (stop) return;
      setConversions(data.connection || null);
      setTestCode(data.connection?.testEventCode || '');
      if (data.connection?.datasetId) setPixelId(data.connection.datasetId);
      if (data.connection?.status === 'connecting' || data.connection?.status === 'error' || (data.connection?.status === 'on' && !data.connection?.datasetId)) {
        api('/api/conversions/datasets').then((list) => { if (!stop) setDatasets(list.datasets || []); }).catch(() => {});
      }
    }).catch(() => { if (!stop) setConversions({ status: 'off', configured: false }); });
    api('/api/lead-ads').then((data) => { if (!stop) setLeadAds(data.connection || null); }).catch(() => {});
    return () => { stop = true; };
  }, []);

  return (
    <Dialog title="Channels" onClose={onClose}>
      <p className="p">Facebook, Instagram, and WhatsApp use HISYNC’s Meta app. A channel stays off until Meta returns an account. Automatic replies stay off.</p>
      {write && metaOn ? (
        <button
          className="btn soft sm"
          style={{ marginTop: 12 }}
          disabled={busy}
          onClick={() => onAct('/api/connections/meta/resync', { method: 'POST' }, (data) => {
            const rows = data?.results || [];
            const pull = data?.pull || {};
            if (!rows.length) return 'No Meta Page/Instagram assets to resync.';
            const feedOk = rows.some((row) => row.hasFeed);
            const rowErr = rows.find((row) => row.error);
            if (rowErr?.error) return `Resync issue: ${rowErr.error}`;
            const pullErr = (pull.errors || [])[0];
            if (pull.hasReadEngagement === false) {
              return `Config tick ≠ token. Stored token scopes: ${(pull.permissions || []).join(', ') || 'none'}. VPS config=${pull.facebookLoginConfigId || 'NOT SET'}. Disconnect/Connect Facebook again.`;
            }
            if (pullErr && /pages_read_engagement|pages_read_user_content|Page Public Content|#10\b|#283\b/i.test(String(pullErr))) {
              if (pull.hasReadEngagement && pull.hasReadUserContent === false) {
                return 'pages_read_engagement is OK, but Meta still blocks visitor comments. In Login config also tick pages_read_user_content (if listed), save, Disconnect/Connect Facebook, Resync.';
              }
              return `Meta blocked comments: ${String(pullErr).slice(0, 180)}`;
            }
            if (pullErr) return `Comment pull failed: ${pullErr}`;
            if (pull.imported > 0) return `Imported ${pull.imported} Facebook comment(s). Open Comments.`;
            if (pull.scanned > 0) return `Found ${pull.scanned} comment(s) already in inbox. Open Comments.`;
            if (pull.posts > 0) return `Saw ${pull.posts} Page post(s) but 0 comments. Comment on a Page post, then Resync.`;
            if (feedOk) return 'Feed is on, but Graph returned 0 posts. Check the Page has public posts.';
            return 'Resync ran, but Page feed is still missing. Reconnect Facebook.';
          })}
        >
          Resync Meta webhooks
        </button>
      ) : null}

      <div className="card stack g6" style={{ marginTop: 14 }}>
        <div className="row g10 between">
          <b>Meta Lead Ads</b>
          <span className="tag sky">{leadAds?.status === 'on' ? 'On' : leadAds?.status === 'needs_facebook' ? 'Needs Facebook' : 'Off'}</span>
        </div>
        <div className="p12">Connect Facebook and choose the Page in Meta. Instant Form leads from that Page enter Enquiries. Sheets remains available under AI &amp; settings.</div>
        {leadAds?.pageNames?.length ? <div className="p12">Page from Meta: {leadAds.pageNames.join(', ')}</div> : null}
        {leadAds?.lastError ? <div className="p12">{leadAds.lastError}</div> : null}
        {write && leadAds?.status !== 'on' ? (
          <button
            className="btn soft sm"
            disabled={busy}
            onClick={() => {
              if (leadAds?.status === 'needs_facebook') {
                return onAct('/api/connections/facebook/oauth-url').then((data) => { if (data?.url) window.location.href = data.url; });
              }
              return onAct('/api/lead-ads/enable', { method: 'POST' }, () => 'Meta Lead Ads is on. New form leads open in Enquiries.').then((data) => {
                if (data?.connection) setLeadAds(data.connection);
              });
            }}
          >
            {leadAds?.status === 'needs_facebook' ? 'Connect Facebook' : 'Enable Lead Ads'}
          </button>
        ) : null}
        {write && leadAds?.status === 'on' ? (
          <button className="btn soft xs" disabled={busy} onClick={() => onAct('/api/lead-ads', { method: 'DELETE' }, () => 'Meta Lead Ads is off.').then((data) => { if (data?.connection) setLeadAds(data.connection); })}>Turn off</button>
        ) : null}
      </div>

      <div className="card stack g6" style={{ marginTop: 14 }}>
        <div className="row g10 between">
          <b>Meta Conversions</b>
          <span className="tag sky">{conversions?.status === 'on' ? 'On' : conversions?.status === 'connecting' ? 'Pick Pixel' : conversions?.configured === false ? 'Not configured' : 'Off'}</span>
        </div>
        <div className="p12">Click <b>Connect</b>, choose your business and Pixel in Meta, then Finish. HISYNC should turn On automatically. Website bookings then send Lead / Schedule events.</div>
        <div className="p12">Optional: paste a Test event code only if you want to verify in Events Manager → Test events → Website.</div>
        {conversions?.datasetName || conversions?.datasetId ? <div className="p12">Selected Pixel: {conversions.datasetName || conversions.datasetId}</div> : null}
        {conversions?.lastError ? <div className="p12">{conversions.lastError}</div> : null}
        {write && conversions?.configured !== false && conversions?.status !== 'on' && conversions?.status !== 'connecting' ? (
          <button className="btn soft sm" disabled={busy} onClick={() => onAct('/api/conversions/oauth-url').then((data) => { if (data?.url) window.location.href = data.url; })}>Connect</button>
        ) : null}
        {write && (conversions?.status === 'connecting' || conversions?.status === 'error') ? (
          <div className="stack g6">
            <div className="p12"><b>Almost done — confirm Pixel</b></div>
            <div className="p12">Meta finished login. Pick your Pixel below if listed. Only if the list is empty, paste the Dataset ID from Events Manager (under the Pixel name).</div>
            {datasets.map((item) => (
              <button
                key={item.id}
                className="btn soft sm"
                disabled={busy || !item.id}
                onClick={() => onAct('/api/conversions/dataset', { method: 'POST', body: { datasetId: item.id } }, () => 'Pixel selected. Next: paste a test event code (optional), then Send test Lead.').then((data) => {
                  if (data?.connection) setConversions(data.connection);
                })}
              >
                Use {item.name || item.id}
              </button>
            ))}
            <input className="ni" placeholder="Paste Dataset / Pixel ID" value={pixelId} onChange={(event) => setPixelId(event.target.value)} />
            <button
              className="btn ink sm"
              disabled={busy || !/^\d{5,}$/.test(pixelId.trim())}
              onClick={() => onAct('/api/conversions/dataset', { method: 'POST', body: { datasetId: pixelId.trim() } }, () => 'Pixel saved. Next: paste a test event code (optional), then Send test Lead.').then((data) => {
                if (data?.connection) setConversions(data.connection);
              })}
            >
              Save Pixel ID
            </button>
            <button className="btn soft xs" disabled={busy} onClick={() => onAct('/api/conversions/oauth-url').then((data) => { if (data?.url) window.location.href = data.url; })}>Connect again</button>
          </div>
        ) : null}
        {write && conversions?.status === 'on' ? (
          <div className="stack g6">
            <div className="p12"><b>Step 3 — Test (recommended)</b></div>
            <div className="p12">Open Meta Events Manager → select this Pixel → Test events → copy the code (looks like TEST12345). Paste it here so HISYNC test events show up there.</div>
            <input className="ni" placeholder="Paste test event code from Events Manager" value={testCode} onChange={(event) => setTestCode(event.target.value)} />
            <button className="btn soft xs" disabled={busy} onClick={() => onAct('/api/conversions/test-code', { method: 'POST', body: { testEventCode: testCode } }, () => 'Test code saved. Now click Send test Lead.').then((data) => { if (data?.connection) setConversions(data.connection); })}>Save test code</button>
            <button className="btn ink sm" disabled={busy} onClick={() => onAct('/api/conversions/test-lead', { method: 'POST' }, () => 'Test Lead sent. Check Events Manager → Test events within a minute.')}>Send test Lead</button>
            <div className="p12">After a successful test, clear the test code and save again before running live campaigns. Website bookings will send Lead / Schedule automatically.</div>
            <button className="btn soft xs" disabled={busy} onClick={() => onAct('/api/conversions', { method: 'DELETE' }, () => 'Meta Conversions is off.').then((data) => { if (data?.connection) setConversions(data.connection); setDatasets([]); })}>Disconnect</button>
          </div>
        ) : null}
        {conversions?.configured === false ? <div className="p12">Conversions is not configured on the server yet. Ask LTAB to set META_CONVERSIONS_CONFIG_ID.</div> : null}
      </div>

      <div className="stack g10" style={{ marginTop: 14 }}>
        {CHANNELS.map(([platform, mode]) => {
          const connection = connections.find((item) => item.platform === platform) || { platform, status: 'off', configured: mode !== 'oauth' };
          return (
            <div key={platform} className="card stack g6">
              <div className="row g10 between">
                <span className="row g8"><Pi k={platform} s={28} /><b>{PLAT_N[platform]}</b></span>
                <span className="tag sky">{channelWord(connection)}</span>
              </div>
              {connection.displayName ? <div className="p12">{connection.displayName}</div> : null}
              {connection.lastError ? <div className="p12">{connection.lastError}</div> : null}
              {write && mode === 'oauth' ? (
                <button className="btn soft sm" disabled={busy || !connection.configured} onClick={() => onAct(`/api/connections/${platform}/oauth-url`).then((data) => { if (data?.url) window.location.href = data.url; })}>Connect</button>
              ) : null}
              {write && mode === 'telegram' && connection.status !== 'on' ? (
                <form className="stack g6" onSubmit={(event) => { event.preventDefault(); onAct('/api/connections/telegram', { method: 'POST', body: { botToken: telegramToken } }, (data) => data.connection.lastError || 'Telegram accepted the bot.'); setTelegramToken(''); }}>
                  <input className="ni" type="password" autoComplete="off" placeholder="Bot token from BotFather" value={telegramToken} onChange={(event) => setTelegramToken(event.target.value)} />
                  <button className="btn ink sm" disabled={busy || !telegramToken.trim()}>Check token</button>
                </form>
              ) : null}
              {write && connection.status !== 'off' ? <button className="btn soft xs" disabled={busy} onClick={() => onAct(`/api/connections/${platform}`, { method: 'DELETE' }, () => `${PLAT_N[platform]} is off.`)}>Disconnect</button> : null}
            </div>
          );
        })}
      </div>
    </Dialog>
  );
}

function LogDialog({ busy, onClose, onSave }) {
  const [platform, setPlatform] = useState('whatsapp');
  const [contactName, setContactName] = useState('');
  const [body, setBody] = useState('');
  return (
    <Dialog title="Log a conversation" onClose={onClose}>
      <p className="p">This is saved in HISYNC only. It is not sent to WhatsApp, Instagram, or any other network.</p>
      <form className="stack g8" style={{ marginTop: 14 }} onSubmit={(event) => { event.preventDefault(); onSave({ platform, contactName, body, kind: 'dm' }); }}>
        <select className="ni" value={platform} onChange={(event) => setPlatform(event.target.value)}>
          {CHANNELS.map(([id]) => <option key={id} value={id}>{PLAT_N[id]}</option>)}
        </select>
        <input className="ni" placeholder="Contact name" value={contactName} onChange={(event) => setContactName(event.target.value)} />
        <textarea className="ni" rows={3} placeholder="What they said" value={body} onChange={(event) => setBody(event.target.value)} />
        <button className="btn pri sm" disabled={busy || !contactName.trim() || !body.trim()}>Save in HISYNC</button>
      </form>
    </Dialog>
  );
}

function ShareDialog({ onClose, onPick }) {
  const [properties, setProperties] = useState([]);
  useEffect(() => {
    api('/api/properties').then((data) => setProperties(data.properties || [])).catch(() => {});
  }, []);
  return (
    <Dialog title="Share property" onClose={onClose}>
      <p className="p">The card is saved on this conversation. It is not sent, and it does not create a tracked link.</p>
      <div className="stack g6" style={{ marginTop: 14 }}>
        {properties.length === 0 ? <p className="p">No properties in this workspace.</p> : null}
        {properties.map((property) => (
          <button key={property.id} className="btn soft sm" onClick={() => onPick(property.name)}>{property.name}</button>
        ))}
      </div>
    </Dialog>
  );
}
