import { useEffect } from 'react';
import p1 from '@handoff/assets/props/p1.jpg';
import p2 from '@handoff/assets/props/p2.jpg';
import p3 from '@handoff/assets/props/p3.jpg';
import p4 from '@handoff/assets/props/p4.jpg';
import p5 from '@handoff/assets/props/p5.jpg';
import p6 from '@handoff/assets/props/p6.jpg';
import instagram from '@handoff/assets/icons/instagram.svg';
import facebook from '@handoff/assets/icons/facebook.svg';
import youtube from '@handoff/assets/icons/youtube.svg';
import whatsapp from '@handoff/assets/icons/whatsapp.svg';
import telegram from '@handoff/assets/icons/telegram.svg';
import google from '@handoff/assets/icons/google.svg';
import meta from '@handoff/assets/icons/meta.svg';
import sheets from '@handoff/assets/icons/sheets.svg';

const PHOTOS = { 1: p1, 2: p2, 3: p3, 4: p4, 5: p5, 6: p6 };
const ICONS = { instagram, facebook, youtube, whatsapp, telegram, google, meta, sheets };
export const PLAT_N = {
  instagram: 'Instagram', facebook: 'Facebook', youtube: 'YouTube', whatsapp: 'WhatsApp',
  telegram: 'Telegram', google: 'Google Business', meta: 'Meta lead ads', sheets: 'Google Sheets',
};
const PLAT_C = {
  instagram: 'var(--p-instagram)', facebook: '#0866FF', youtube: '#FF0000', whatsapp: '#25D366',
  telegram: '#26A5E4', google: '#4285F4', meta: '#0467DF', sheets: '#0F9D58',
};
const AV = ['var(--sky-t)', 'var(--mint-t)', 'var(--sun-t)', 'var(--pink-t)', 'var(--violet-t)'];

const PATHS = {
  home: <path d="M4 11.5 12 4l8 7.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />,
  inbox: <><path d="M4 6h16v12H4z" /><path d="m4 7 8 6 8-6" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="17" cy="9" r="2.2" /><path d="M16 19c.3-2.2 1.6-3.8 4-4.5" /></>,
  cal: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M8 3.5V7M16 3.5V7M4 10h16" /></>,
  building: <><path d="M5 21V5a1 1 0 0 1 1-1h7v17" /><path d="M13 9h5a1 1 0 0 1 1 1v11" /><path d="M8 8h2M8 12h2M8 16h2M16 13h2M16 17h2" /></>,
  globe: <><circle cx="12" cy="12" r="8" /><path d="M4 12h16M12 4c2.5 2.4 3.8 5.2 3.8 8s-1.3 5.6-3.8 8c-2.5-2.4-3.8-5.2-3.8-8S9.5 6.4 12 4z" /></>,
  rocket: <><path d="M12 19c-4 0-7-3-7-7 4-1 7-4 8-8 4 1 7 5 7 8 0 4-3 7-8 7z" /><path d="M9 15c-1 2-3 3-5 3 0-2 1-4 3-5" /></>,
  gear: <><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3V20.5M4.8 6.6l1.6 1.6M17.6 15.8l1.6 1.6M3.5 12h2.2M18.3 12h2.2M6.4 17.6l1.6-1.6M16 7.2l1.6-1.6" /></>,
  search: <><circle cx="11" cy="11" r="6" /><path d="m20 20-3.5-3.5" /></>,
  send: <path d="M4 12 20 4l-6 16-2.5-6.5z" />,
  spark: <path d="M12 3.5 13.6 9 19 10.5 13.6 12 12 17.5 10.4 12 5 10.5 10.4 9z" />,
  wallet: <><path d="M4 7h14a2 2 0 0 1 2 2v9H6a2 2 0 0 1-2-2Z" /><path d="M4 7 15 4v3" /></>,
  grid: <><rect x="4" y="4" width="7" height="7" rx="1.5" /><rect x="13" y="4" width="7" height="7" rx="1.5" /><rect x="4" y="13" width="7" height="7" rx="1.5" /><rect x="13" y="13" width="7" height="7" rx="1.5" /></>,
  bolt: <path d="M13 3 5 14h6l-1 7 8-11h-6z" />,
  palette: <><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.4 0 2-1 1.4-2.2-.6-1.2.2-2.3 1.5-2.3H17A3.5 3.5 0 0 0 20.5 12 8.5 8.5 0 0 0 12 3.5Z" /><circle cx="8" cy="11" r="1" /><circle cx="11" cy="7.5" r="1" /></>,
  play: <path d="M8 5.5v13l11-6.5z" />,
  link: <><path d="M10 13a5 5 0 0 0 7.1.1l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" /><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1" /></>,
  back: <path d="M15 6 9 12l6 6" />,
  check: <path d="m5 12 5 5L20 7" />,
  x: <path d="M7 7l10 10M17 7 7 17" />,
  chat: <path d="M5 6h14v9H8l-3 3z" />,
  doc: <><path d="M7 3.5h7l5 5V20a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1z" /><path d="M14 3.5V9h5.5" /></>,
  clock: <><circle cx="12" cy="12" r="8" /><path d="M12 8v5l3 2" /></>,
  phone: <path d="M8 4.5h3l1 3.5-2 1.2a10 10 0 0 0 5 5L16.5 12l3.5 1v3a2 2 0 0 1-2.2 2A14 14 0 0 1 6 6.7 2 2 0 0 1 8 4.5z" />,
  book: <><path d="M5 5.5A2.5 2.5 0 0 1 7.5 3H19v16H7.5A2.5 2.5 0 0 0 5 21.5z" /><path d="M5 5.5v16" /></>,
  split: <><circle cx="6" cy="6" r="2.2" /><circle cx="18" cy="6" r="2.2" /><circle cx="12" cy="18" r="2.2" /><path d="M8 7.5 11 16M16 7.5 13 16" /></>,
  sliders: <><path d="M5 8h14M5 16h14" /><circle cx="9" cy="8" r="2.2" /><circle cx="15" cy="16" r="2.2" /></>,
  target: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1.5" /></>,
  chev: <path d="m9 7 5 5-5 5" />,
  down: <path d="m7 10 5 5 5-5" />,
  edit: <><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></>,
  bell: <><path d="M7 10a5 5 0 0 1 10 0c0 4 1.5 5.5 1.5 5.5H5.5S7 14 7 10z" /><path d="M10.5 18.5a1.5 1.5 0 0 0 3 0" /></>,
};

export function Glyph({ n, s = 19 }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" width={s} height={s} aria-hidden="true">
      {PATHS[n]}
    </svg>
  );
}

export function Pi({ k, s = 36, r }) {
  return (
    <span className="pi" style={{ width: s, height: s, borderRadius: r ?? Math.round(s * 0.3), background: PLAT_C[k] || '#999' }}>
      {ICONS[k] ? <img src={ICONS[k]} alt="" /> : <b style={{ color: '#fff', fontSize: s * 0.32 }}>{(PLAT_N[k] || k).slice(0, 1)}</b>}
    </span>
  );
}

export function Av({ ini, s = 40, i = 0, k }) {
  return (
    <span style={{ position: 'relative', flex: 'none', display: 'inline-block' }}>
      <span className="av" style={{ width: s, height: s, background: AV[i % 5], fontSize: s * 0.34 }}>{ini}</span>
      {k ? <span style={{ position: 'absolute', right: -3, bottom: -3, border: '2px solid var(--paper)', borderRadius: 8, lineHeight: 0 }}><Pi k={k} s={18} r={6} /></span> : null}
    </span>
  );
}

export function Tog({ on, onClick, label }) {
  return <button type="button" className={'tog' + (on ? ' on' : '')} onClick={onClick} aria-pressed={on} aria-label={label || 'Toggle'} />;
}

export function Credit({ n }) {
  return <span className="credit" title="Preview balance. Credits are not billed yet."><i />{n}</span>;
}

export function Photo({ n, h, r = 0, children }) {
  return (
    <div style={{ height: h, borderRadius: r, background: `#ddd center/cover url(${PHOTOS[n] || p1})`, position: 'relative', overflow: 'hidden' }}>
      {children}
    </div>
  );
}

export function Ring({ v, s = 48, sw = 5, c = 'var(--orange)', children }) {
  const radius = (s - sw) / 2;
  const circ = 2 * Math.PI * radius;
  return (
    <div className="ring" style={{ width: s, height: s }}>
      <svg width={s} height={s}>
        <circle cx={s / 2} cy={s / 2} r={radius} fill="none" stroke="rgba(18,18,18,.08)" strokeWidth={sw} />
        <circle cx={s / 2} cy={s / 2} r={radius} fill="none" stroke={c} strokeWidth={sw} strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - v / 100)} />
      </svg>
      <span style={{ position: 'relative' }}>{children}</span>
    </div>
  );
}

export const scoreC = (score) => (score >= 75 ? 'var(--orange)' : score >= 50 ? 'var(--sun-d)' : 'var(--sky-d)');
export const scoreL = (score) => (score >= 75 ? 'Hot' : score >= 50 ? 'Warm' : 'Cold');

const STATUS = {
  new: ['sky', 'New'],
  booked: ['sun', 'Visit booked'],
  queued: ['sky', 'Queued'],
  handoff: ['or', 'Needs you'],
  replied: ['mint', 'HISYNC replied'],
  agent_replied: ['ink', 'You replied'],
};

export function StatusTag({ status }) {
  const [kind, label] = STATUS[status] || ['sky', status];
  return <span className={'tag ' + kind}><i />{label}</span>;
}

export function Toast({ message, onDone }) {
  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(onDone, 3200);
    return () => clearTimeout(timer);
  }, [message, onDone]);
  if (!message) return null;
  return <div className="toast" role="status">{message}</div>;
}

export function Dialog({ title, children, onClose }) {
  useEffect(() => {
    function onKey(event) {
      if (event.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="modal-back" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(event) => event.stopPropagation()}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
