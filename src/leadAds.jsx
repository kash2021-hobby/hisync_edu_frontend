import { useEffect, useState } from 'react';
import { api } from './api.js';
import { Pi } from './ui.jsx';

export function MetaLeadAdsPanel({ write, onNotice }) {
  const [connection, setConnection] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function load() {
    return api('/api/lead-ads').then((data) => setConnection(data.connection || null));
  }

  useEffect(() => {
    load().catch((err) => setError(err.message));
  }, []);

  async function enable() {
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/lead-ads/enable', { method: 'POST' });
      setConnection(data.connection);
      onNotice?.(data.connection?.lastError
        ? `Meta Lead Ads is on, with a note: ${data.connection.lastError}`
        : 'Meta Lead Ads is on. New Instant Form leads land in Enquiries with full answers.');
    } catch (err) {
      if (err.code === 'needs_facebook' || /Connect Facebook/i.test(err.message || '')) {
        try {
          const oauth = await api('/api/connections/facebook/oauth-url');
          if (oauth?.url) {
            onNotice?.('In Meta, choose the Facebook Page for this Lead Ad, then come back and click Enable Lead Ads.');
            window.location.href = oauth.url;
            return;
          }
        } catch (oauthErr) {
          setError(oauthErr.message || err.message);
          return;
        }
      }
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function disable() {
    setBusy(true);
    setError('');
    try {
      const data = await api('/api/lead-ads', { method: 'DELETE' });
      setConnection(data.connection);
      onNotice?.('Meta Lead Ads is off. Existing leads stay in HISYNC. Google Sheets is unchanged.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  if (!connection && !error) {
    return <div className="card"><b>Meta Lead Ads</b><p className="p12">Loading…</p></div>;
  }

  const status = connection?.status || 'off';
  const tag = status === 'on' ? 'mint' : status === 'needs_facebook' ? 'sun' : '';

  return (
    <div className="card">
      <div className="row g12">
        <Pi k="meta" s={42} />
        <div className="grow">
          <b>Meta Lead Ads</b>
          <div className="p12">
            Connect Facebook and choose the Page in Meta. Instant Form leads from that Page sync into Enquiries.
            You can still use Google Sheets as a second option below.
          </div>
        </div>
        <span className={'tag ' + tag}>
          {status === 'on' ? 'On' : status === 'needs_facebook' ? 'Needs Facebook' : 'Off'}
        </span>
      </div>

      {connection?.pageNames?.length ? (
        <p className="p12" style={{ marginTop: 12 }}>Page from Meta: {connection.pageNames.join(', ')}</p>
      ) : null}
      {connection?.lastError ? <p className="err" style={{ marginTop: 10 }}>{connection.lastError}</p> : null}

      <div className="row g8" style={{ marginTop: 14 }}>
        {write && status !== 'on' ? (
          <button className="btn ink sm" type="button" disabled={busy} onClick={enable}>
            {status === 'needs_facebook' ? 'Connect Facebook & enable' : 'Enable Lead Ads'}
          </button>
        ) : null}
        {write && status === 'on' ? (
          <button className="btn soft sm" type="button" disabled={busy} onClick={disable}>Turn off</button>
        ) : null}
      </div>
      {error ? <p className="err" style={{ marginTop: 10 }}>{error}</p> : null}
    </div>
  );
}
