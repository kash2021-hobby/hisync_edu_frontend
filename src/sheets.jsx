import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Pi } from './ui.jsx';

export function AdminSheets() {
  const [status, setStatus] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api('/api/admin/integrations/google-sheets').then((data) => setStatus(data.googleSheets)).catch((err) => setError(err.message));
  }, []);
  return (
    <>
      <div className="dtop"><h1>Google Sheets</h1></div>
      <div className="dpad" style={{ maxWidth: 720 }}>
        {error ? <p className="err">{error}</p> : null}
        {!status && !error ? <p className="p">Checking the service account…</p> : null}
        {status ? (
          <div className="kpi">
            <div className="row g12">
              <Pi k="sheets" s={42} />
              <div className="grow">
                <b>Service account</b>
                <div className="p12">{status.configured ? status.email : 'Not configured'}</div>
              </div>
              <span className={'tag ' + (status.configured ? 'mint' : 'sun')}>{status.configured ? 'Ready' : 'Missing'}</span>
            </div>
            <p className="p" style={{ marginTop: 14 }}>
              {status.configured
                ? 'Workspaces share their spreadsheet with this address as an Editor. The private key stays on the server and is not shown here.'
                : 'Set GOOGLE_SERVICE_ACCOUNT_JSON on the API server to the service-account key. Until that is present, workspaces cannot connect a spreadsheet. The private key is never sent to this page.'}
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}

export function SheetsPanel({ write, onNotice, planKey }) {
  const [page, setPage] = useState(null);
  const [spreadsheet, setSpreadsheet] = useState('');
  const [campaignName, setCampaignName] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function load() {
    return api('/api/tenant/integrations/google-sheets').then((data) => setPage(data.googleSheets));
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, [planKey]);

  async function connect(event) {
    event.preventDefault();
    setSaving(true);
    setError('');
    try {
      const data = await api('/api/tenant/integrations/google-sheets', {
        method: 'PUT',
        body: { spreadsheet, campaignName: campaignName.trim() || undefined },
      });
      setPage(data.googleSheets);
      setSpreadsheet('');
      setCampaignName('');
      onNotice?.('Spreadsheet connected.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function disconnect(id) {
    setSaving(true);
    setError('');
    try {
      const path = id
        ? `/api/tenant/integrations/google-sheets?id=${encodeURIComponent(id)}`
        : '/api/tenant/integrations/google-sheets';
      const data = await api(path, { method: 'DELETE' });
      setPage(data.googleSheets);
      onNotice?.('Spreadsheet disconnected. Existing leads stay in HISYNC.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (!page) return <div className="card"><b>Google Sheets</b><p className="p12">Loading the connection…</p></div>;
  const integrations = page.integrations?.length
    ? page.integrations
    : (page.integration ? [page.integration] : []);
  const canConnect = page.entitled && page.configured && write;

  return (
    <div className="card">
      <div className="row g12">
        <Pi k="sheets" s={42} />
        <div className="grow">
          <b>Google Sheets</b>
          <div className="p12">
            {integrations.length
              ? `${integrations.length} campaign sheet${integrations.length === 1 ? '' : 's'} connected`
              : 'Connect one sheet per campaign. New rows show up in Enquiries within a few seconds.'}
          </div>
        </div>
        {integrations.length ? <span className="tag mint">Connected</span> : <span className="tag">Off</span>}
      </div>

      {page.configured && page.serviceEmail ? (
        <p className="p12" style={{ marginTop: 12 }}>Share each sheet with <b>{page.serviceEmail}</b> as an Editor.</p>
      ) : null}
      {!page.entitled ? <p className="p12" style={{ marginTop: 12 }}>Google Sheets is on the Pro and Elite plans. This workspace cannot connect one yet.</p> : null}
      {page.entitled && !page.configured ? (
        <p className="p12" style={{ marginTop: 12 }}>The platform service account is not configured, so a spreadsheet cannot be verified yet.</p>
      ) : null}

      {integrations.map((item) => (
        <div key={item.id || item.spreadsheetId} style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          <div className="row between g8">
            <div className="grow">
              <b style={{ fontSize: 13.5 }}>{item.campaignName || item.title || 'Campaign'}</b>
              <div className="p12">{item.title || item.spreadsheetId}</div>
              <div className="p12">Tab {item.tab}. A person already in HISYNC is skipped.</div>
              <div className="p12">{item.lastPolledAt ? `Last read ${new Date(item.lastPolledAt).toLocaleString()}` : 'The first read has not finished yet.'}</div>
              {item.lastError ? <p className="err">{item.lastError}</p> : null}
            </div>
            <span className={'tag ' + (item.status === 'connected' ? 'mint' : 'sun')}>
              {item.status === 'connected' ? 'Connected' : 'Needs a retry'}
            </span>
          </div>
          {write ? (
            <button className="btn soft sm" type="button" style={{ marginTop: 10 }} onClick={() => disconnect(item.id)} disabled={saving}>
              Disconnect
            </button>
          ) : null}
        </div>
      ))}

      {canConnect ? (
        <form onSubmit={connect} style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          <b style={{ fontSize: 13.5 }}>{integrations.length ? 'Add another campaign sheet' : 'Connect a campaign sheet'}</b>
          <label className="field" style={{ marginTop: 10 }}>
            <span>Campaign name</span>
            <input className="ni" value={campaignName} onChange={(event) => setCampaignName(event.target.value)} placeholder="e.g. Instant Form · Baner Nov" />
          </label>
          <label className="field">
            <span>Spreadsheet link</span>
            <input className="ni" value={spreadsheet} onChange={(event) => setSpreadsheet(event.target.value)} placeholder="https://docs.google.com/spreadsheets/d/…" />
          </label>
          <button className="btn ink sm" style={{ marginTop: 12 }} disabled={saving || spreadsheet.trim().length < 10}>
            {saving ? 'Checking access…' : 'Connect sheet'}
          </button>
        </form>
      ) : null}

      {error ? <p className="err">{error}</p> : null}
    </div>
  );
}
