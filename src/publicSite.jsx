import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { apiUrl } from './api.js';
import { Glyph, Pi } from './ui.jsx';

function sessionId() {
  const key = 'hycin.siteSession';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
  }
  return id;
}

function readCookie(name) {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

/** Capture fbclid from ad links and keep Meta click cookies for Conversions API attribution. */
function metaClickIds() {
  try {
    const params = new URLSearchParams(window.location.search);
    const fbclid = String(params.get('fbclid') || '').trim();
    if (fbclid) {
      const fbc = `fb.1.${Date.now()}.${fbclid}`;
      localStorage.setItem('hycin.fbclid', fbclid);
      localStorage.setItem('hycin.fbc', fbc);
      document.cookie = `_fbc=${encodeURIComponent(fbc)};path=/;max-age=${90 * 24 * 3600};SameSite=Lax`;
    }
    const fbc = readCookie('_fbc') || localStorage.getItem('hycin.fbc') || '';
    const fbp = readCookie('_fbp') || localStorage.getItem('hycin.fbp') || '';
    if (!fbp) {
      const created = `fb.1.${Date.now()}.${Math.floor(Math.random() * 1e10)}`;
      localStorage.setItem('hycin.fbp', created);
      document.cookie = `_fbp=${encodeURIComponent(created)};path=/;max-age=${90 * 24 * 3600};SameSite=Lax`;
    }
    return {
      fbclid: localStorage.getItem('hycin.fbclid') || fbclid || undefined,
      fbc: fbc || localStorage.getItem('hycin.fbc') || undefined,
      fbp: readCookie('_fbp') || localStorage.getItem('hycin.fbp') || undefined,
    };
  } catch {
    return {};
  }
}

function usePageMeta(title, description) {
  useEffect(() => {
    if (!title) return undefined;
    const previous = document.title;
    document.title = title;
    let tag = document.querySelector('meta[name="description"]');
    const created = !tag;
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'description');
      document.head.appendChild(tag);
    }
    const previousDescription = tag.getAttribute('content');
    if (description) tag.setAttribute('content', description);
    return () => {
      document.title = previous;
      if (created) tag.remove();
      else if (previousDescription) tag.setAttribute('content', previousDescription);
    };
  }, [title, description]);
}

function useSiteTrack(slug, propertySlug, enabled) {
  const [params] = useSearchParams();
  const utm = params.get('utm_source');
  useEffect(() => { metaClickIds(); }, [params]);
  const send = useCallback((type, extra = {}) => {
    if (!enabled || !slug) return;
    fetch(apiUrl('/api/e'), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        slug,
        sessionId: sessionId(),
        type,
        propertySlug: propertySlug || null,
        path: window.location.pathname,
        referrer: document.referrer || null,
        utmSource: utm,
        ...extra,
      }),
    }).catch(() => {});
  }, [enabled, slug, propertySlug, utm]);
  useEffect(() => { send('open'); }, [send]);
  return send;
}

function heading(theme) {
  const ink = theme?.k === 'ink';
  return {
    fontFamily: theme?.font || 'Georgia, serif',
    fontWeight: ink ? 800 : 400,
    letterSpacing: ink ? '-.04em' : '-.01em',
    lineHeight: 1.02,
  };
}

function initials(name) {
  return String(name || 'HY').split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase();
}

function waLink(number) {
  const digits = String(number || '').replace(/[^\d]/g, '');
  return digits ? `https://wa.me/${digits}` : '';
}

function Cover({ h, children }) {
  return <div style={{ height: h, position: 'relative', background: 'linear-gradient(160deg,#F6E7D4,#E7D3B5)' }}>{children}</div>;
}

function money(market, amount) {
  if (!amount) return '—';
  return new Intl.NumberFormat(market === 'US' ? 'en-US' : 'en-IN', {
    style: 'currency',
    currency: market === 'US' ? 'USD' : 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function monthlyPayment(principal, annual, years) {
  const months = years * 12;
  if (!principal || !months) return 0;
  const rate = annual / 100 / 12;
  if (!rate) return principal / months;
  return principal * rate / (1 - (1 + rate) ** -months);
}

export function PortfolioView({ page, wide = false, track, interactive = true }) {
  const theme = page.theme;
  const H = heading(theme);
  const [area, setArea] = useState('All');
  const areas = ['All', ...(page.areas || [])];
  const projects = (page.properties || []).filter((property) => area === 'All' || (property.location || '').toLowerCase().includes(area.toLowerCase()));
  const stats = [
    [String(page.stats?.families ?? 0), 'Families helped'],
    [String(page.stats?.projects ?? page.properties?.length ?? 0), 'Projects'],
  ];
  if (page.review?.rating) stats.push([page.review.rating, 'Google']);
  else if (page.yearsLabel) stats.push([page.yearsLabel, 'Experience']);
  const whatsapp = waLink(page.whatsapp);
  const book = interactive ? `/s/${page.slug}/visit` : null;

  return (
    <div className={wide ? '' : 'site-page'} style={{ background: '#FAF8F4', color: '#1d1b18' }}>
      {page.sections?.hero !== false ? (
        <div data-track="hero" className={wide ? 'site-hero wide' : 'site-hero'} style={{ background: theme.bg, color: theme.fg }}>
          <div>
            <div className="row between">
              <span style={{ ...H, fontSize: 15, fontWeight: 700 }}>{page.brand}</span>
            </div>
            <div className="row g12" style={{ marginTop: 26 }}>
              <span className="av" style={{ width: 56, height: 56, background: theme.ac, color: theme.bg, fontSize: 18 }}>{initials(page.name)}</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{page.name}</div>
                <div style={{ fontSize: 11, opacity: .7 }}>{[page.licenceNo, page.yearsLabel].filter(Boolean).join(' · ') || page.host}</div>
              </div>
            </div>
            <h1 style={{ ...H, fontSize: wide ? 46 : 36, marginTop: 18 }}>{page.headline}</h1>
            {page.tagline ? <p style={{ fontSize: 14, lineHeight: 1.5, opacity: .78, marginTop: 12 }}>{page.tagline}</p> : null}
            {page.sections?.contact !== false ? (
              <div className="row g8" style={{ marginTop: 18 }}>
                {book ? <Link className="btn sm" style={{ background: theme.ac, color: theme.bg, textDecoration: 'none' }} to={book} onClick={() => track?.('cta_book')}>Book a visit</Link> : <span className="btn sm" style={{ background: theme.ac, color: theme.bg }}>Book a visit</span>}
                {whatsapp ? <a className="btn sm" style={{ border: '1.5px solid ' + theme.fg, color: theme.fg, textDecoration: 'none' }} href={whatsapp} target="_blank" rel="noreferrer" onClick={() => track?.('cta_whatsapp')}><Pi k="whatsapp" s={18} />WhatsApp</a> : null}
              </div>
            ) : null}
            <div className="row g20" style={{ marginTop: 22, paddingTop: 16, borderTop: '1px solid rgba(127,127,127,.25)' }}>
              {stats.map(([value, label]) => <div key={label}><div style={{ ...H, fontSize: 22 }}>{value}</div><div style={{ fontSize: 10, opacity: .6, textTransform: 'uppercase', letterSpacing: '.08em' }}>{label}</div></div>)}
            </div>
          </div>
          {wide ? <Cover h={260} /> : null}
        </div>
      ) : null}

      {page.sections?.properties !== false ? (
        <div data-track="projects">
          <div style={{ padding: wide ? '24px 48px 6px' : '22px 16px 6px' }}>
            <div className="row between"><h2 style={{ ...H, fontSize: 24, color: '#1d1b18' }}>Current projects</h2><span style={{ fontSize: 12, color: '#777' }}>{projects.length}</span></div>
            {areas.length > 1 ? <div className="row g6" style={{ marginTop: 10, overflowX: 'auto' }}>{areas.map((item) => <button type="button" key={item} className="chip" onClick={() => setArea(item)} style={{ height: 30, background: area === item ? theme.bg : '#fff', color: area === item ? theme.fg : '#333', borderColor: 'rgba(0,0,0,.08)' }}>{item}</button>)}</div> : null}
          </div>
          <div className={wide ? 'site-projects wide' : 'site-projects'}>
            {projects.length === 0 ? <p className="p12">{area === 'All' ? 'No projects are live on this site yet.' : `No projects in ${area}.`}</p> : projects.map((property) => {
              const card = (
                <>
                  <Cover h={wide ? 120 : 170}>
                    <span style={{ position: 'absolute', top: 10, left: 10, background: '#fff', borderRadius: 99, padding: '4px 10px', fontSize: 10.5, fontWeight: 700 }}>{property.stageLabel || 'Live'}</span>
                  </Cover>
                  <div style={{ padding: '12px 14px 14px' }}>
                    <div className="row between"><span style={{ ...H, fontSize: 19, color: '#1d1b18' }}>{property.name}</span><b style={{ fontSize: 14 }}>{property.priceFrom || 'Price on request'}</b></div>
                    <div style={{ fontSize: 12, color: '#777', marginTop: 3 }}>{[property.typeLabel, property.location].filter(Boolean).join(' · ')}</div>
                  </div>
                </>
              );
              const style = { textAlign: 'left', background: '#fff', borderRadius: 18, overflow: 'hidden', boxShadow: '0 1px 0 rgba(0,0,0,.06)', color: 'inherit', textDecoration: 'none', display: 'block' };
              return interactive
                ? <Link key={property.id} to={`/s/${page.slug}/${property.slug}`} style={style}>{card}</Link>
                : <div key={property.id} style={style}>{card}</div>;
            })}
          </div>
        </div>
      ) : null}

      {page.sections?.about !== false && page.about ? (
        <div data-track="about" style={{ margin: wide ? '18px 48px' : '18px 16px', padding: 18, borderRadius: 18, background: '#fff' }}>
          <h2 style={{ ...H, fontSize: 22, color: '#1d1b18' }}>About {page.name.split(' ')[0]}</h2>
          <p style={{ fontSize: 13.5, lineHeight: 1.55, color: '#555', marginTop: 8 }}>{page.about}</p>
          {page.languages?.length ? <div className="row g6 wrap" style={{ marginTop: 12 }}>{page.languages.map((language) => <span key={language} className="tag">{language}</span>)}</div> : null}
        </div>
      ) : null}

      {page.sections?.areas !== false && page.areas?.length ? (
        <div data-track="areas" style={{ margin: wide ? '0 48px 18px' : '0 16px 18px', padding: 18, borderRadius: 18, background: '#fff' }}>
          <h2 style={{ ...H, fontSize: 22, color: '#1d1b18' }}>Areas</h2>
          <div className="row g6 wrap" style={{ marginTop: 12 }}>{page.areas.map((item) => <span key={item} className="chip" style={{ height: 32 }}>{item}</span>)}</div>
        </div>
      ) : null}

      {page.sections?.reviews !== false && page.review ? (
        <div data-track="reviews" style={{ margin: wide ? '0 48px 18px' : '0 16px 18px', padding: 18, borderRadius: 18, background: '#fff' }}>
          <div className="row g6"><Pi k="google" s={20} /><b style={{ fontSize: 13 }}>{[page.review.rating, page.review.count ? `${page.review.count} reviews` : null].filter(Boolean).join(' · ')}</b></div>
          <p style={{ ...H, fontSize: 17, lineHeight: 1.3, marginTop: 10, color: '#1d1b18' }}>“{page.review.quote}”</p>
          {page.review.author ? <div style={{ fontSize: 12, color: '#777', marginTop: 6 }}>— {page.review.author}</div> : null}
        </div>
      ) : null}

      {page.sections?.calculator ? <LoanCalculator wide={wide} market={page.market} theme={theme} /> : null}

      {page.sections?.contact !== false ? (
        <div data-track="contact" style={{ background: theme.bg, color: theme.fg, padding: '22px 20px', textAlign: 'center' }}>
          <h2 style={{ ...H, fontSize: 24 }}>Let’s find your home.</h2>
          {book ? <Link className="btn sm" style={{ background: theme.ac, color: theme.bg, marginTop: 14, textDecoration: 'none' }} to={book} onClick={() => track?.('cta_book')}>Book a free site visit</Link> : <span className="btn sm" style={{ background: theme.ac, color: theme.bg, marginTop: 14 }}>Book a free site visit</span>}
          <div style={{ fontSize: 10, opacity: .5, marginTop: 18, letterSpacing: '.08em', textTransform: 'uppercase' }}>Powered by HISYNC</div>
        </div>
      ) : <div style={{ textAlign: 'center', fontSize: 10, letterSpacing: '.08em', textTransform: 'uppercase', color: '#aaa', padding: 18 }}>Powered by HISYNC</div>}
    </div>
  );
}

function LoanCalculator({ wide, market, theme }) {
  const [price, setPrice] = useState('');
  const [rate, setRate] = useState('8.5');
  const [years, setYears] = useState('20');
  const payment = monthlyPayment(Number(price), Number(rate), Number(years));
  return (
    <div data-track="calculator" style={{ margin: wide ? '0 48px 18px' : '0 16px 18px', padding: 18, borderRadius: 18, background: '#fff' }}>
      <h2 style={{ fontFamily: theme.font, fontSize: 22, color: '#1d1b18' }}>Home-loan calculator</h2>
      <div className="row g8" style={{ marginTop: 12, alignItems: 'flex-end' }}>
        <label className="field grow"><span>Price</span><input className="ni" inputMode="numeric" value={price} onChange={(event) => setPrice(event.target.value.replace(/[^\d]/g, ''))} /></label>
        <label className="field"><span>Rate %</span><input className="ni" value={rate} onChange={(event) => setRate(event.target.value)} /></label>
        <label className="field"><span>Years</span><input className="ni" value={years} onChange={(event) => setYears(event.target.value.replace(/[^\d]/g, ''))} /></label>
      </div>
      <div style={{ marginTop: 12, fontFamily: theme.font, fontSize: 28 }}>{price ? money(market, payment) : 'Enter a price'} <span style={{ fontSize: 12, color: '#777' }}>/ month</span></div>
    </div>
  );
}

export function PropertyView({ page, property, track }) {
  const theme = page.theme;
  const H = heading(theme);
  const [tab, setTab] = useState(0);
  const whatsapp = waLink(page.whatsapp);
  const facts = [[property.priceFrom || 'On request', 'Starting'], [property.typeLabel || 'Home', 'Homes'], [property.possession || '—', 'Possession']];
  return (
    <div style={{ minHeight: '100vh', background: '#FAF8F4', color: '#1d1b18', display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1 }}>
        <div data-track="gallery" style={{ position: 'relative' }}>
          <Cover h={300}>
            <span style={{ position: 'absolute', top: 12, left: 12, background: '#fff', borderRadius: 99, padding: '5px 11px', fontSize: 11, fontWeight: 700 }}>{property.stageLabel || 'Live'}</span>
          </Cover>
        </div>
        <div data-track="overview" style={{ padding: '18px 18px 0' }}>
          <div style={{ fontSize: 11, letterSpacing: '.1em', textTransform: 'uppercase', color: '#8a8378' }}>{[property.developer, property.location].filter(Boolean).join(' · ')}</div>
          <h1 style={{ ...H, fontSize: 34, marginTop: 8 }}>{property.name}</h1>
          <div className="row g16" style={{ marginTop: 16, flexWrap: 'wrap' }}>
            {facts.map(([value, label]) => <div key={label}><div style={{ ...H, fontSize: 19 }}>{value}</div><div style={{ fontSize: 10, color: '#8a8378', textTransform: 'uppercase', letterSpacing: '.08em', marginTop: 2 }}>{label}</div></div>)}
          </div>
          {property.reraOrHoa ? <div className="tag" style={{ marginTop: 12 }}>{property.reraOrHoa}</div> : null}
        </div>
        <div className="row g6" style={{ padding: '18px 18px 0', overflowX: 'auto' }}>
          {['Floor plans', 'Amenities', 'Location', 'Payment plan'].map((label, index) => (
            <button type="button" key={label} className="chip" onClick={() => setTab(index)} style={{ height: 34, background: tab === index ? theme.bg : '#fff', color: tab === index ? theme.fg : '#333', borderColor: 'rgba(0,0,0,.08)' }}>{label}</button>
          ))}
        </div>
        <div style={{ padding: '12px 18px' }}>
          {tab === 0 ? (
            <div data-track="floor_plans" className="stack g8">
              {property.sizeRange || property.priceFrom ? (
                <div className="row g12" style={{ background: '#fff', borderRadius: 16, padding: 12 }}>
                  <div style={{ width: 64, height: 64, borderRadius: 10, background: '#F1EEE7', display: 'grid', placeItems: 'center', fontFamily: 'var(--f-mono)', fontSize: 8, color: '#999', textAlign: 'center', flex: 'none' }}>FLOOR<br />PLAN</div>
                  <div className="grow"><b style={{ fontSize: 14 }}>{property.typeLabel || property.name}</b><div style={{ fontSize: 12, color: '#777' }}>{property.sizeRange || 'Size on request'}</div></div>
                  <b style={{ fontSize: 14 }}>{property.priceFrom || 'On request'}</b>
                </div>
              ) : <p className="p12">No floor plans have been added.</p>}
            </div>
          ) : null}
          {tab === 1 ? <div data-track="amenities" className="row g6 wrap">{property.amenities?.length ? property.amenities.map((item) => <span key={item} className="chip" style={{ height: 36 }}>{item}</span>) : <p className="p12">No amenities have been added.</p>}</div> : null}
          {tab === 2 ? <div data-track="location" style={{ height: 160, borderRadius: 16, background: 'repeating-linear-gradient(45deg,#EDE9E1 0 10px,#F4F1EA 10px 20px)', display: 'grid', placeItems: 'center', fontFamily: 'var(--f-mono)', fontSize: 10, color: '#8a8378' }}>MAP · {(property.location || 'LOCATION').toUpperCase()}</div> : null}
          {tab === 3 ? <div data-track="payment_plan" style={{ background: '#fff', borderRadius: 16, padding: 14 }}><p className="p12">No payment plan has been added for this project.</p></div> : null}
        </div>
        <div data-track="agent_card" className="row g12" style={{ margin: '6px 18px 18px', background: '#fff', borderRadius: 18, padding: 14 }}>
          <span className="av" style={{ width: 46, height: 46, background: theme.bg, color: theme.fg, fontSize: 15 }}>{initials(page.name)}</span>
          <div className="grow"><b style={{ fontSize: 14 }}>{page.name}</b><div style={{ fontSize: 11.5, color: '#777' }}>Your advisor{page.licenceNo ? ` · ${page.licenceNo}` : ''}</div></div>
          {whatsapp ? <a className="ib" href={whatsapp} target="_blank" rel="noreferrer" onClick={() => track?.('cta_whatsapp')} style={{ background: '#25D366', color: '#fff', padding: 10 }}><Glyph n="chat" /></a> : null}
        </div>
        <Link to={`/s/${page.slug}`} style={{ margin: '0 18px 18px', fontSize: 12.5, fontWeight: 700, color: '#555', display: 'inline-flex' }}>See all {page.properties.length} projects by {page.name.split(' ')[0]} →</Link>
        <div style={{ textAlign: 'center', fontSize: 9.5, letterSpacing: '.1em', textTransform: 'uppercase', color: '#aaa', paddingBottom: 14 }}>Powered by HISYNC</div>
      </div>
      <div className="row g8" style={{ position: 'sticky', bottom: 0, padding: '10px 14px 20px', background: '#fff', borderTop: '1px solid rgba(0,0,0,.06)' }}>
        <button type="button" className="btn sm" disabled title="No brochure has been uploaded" style={{ border: '1.5px solid #1d1b18' }}><span style={{ width: 16 }}><Glyph n="doc" /></span>Brochure</button>
        <Link className="btn sm grow" style={{ background: theme.bg, color: theme.fg, textDecoration: 'none' }} to={`/s/${page.slug}/visit?property=${property.slug}`} onClick={() => track?.('cta_book')}>Book a site visit</Link>
      </div>
    </div>
  );
}

function SiteMessage({ title, body }) {
  return (
    <main style={{ minHeight: '100vh', background: '#FBF8F2', display: 'grid', placeItems: 'center', padding: 24 }}>
      <div style={{ maxWidth: 420 }}>
        <h1 className="d" style={{ fontSize: 40 }}>{title}</h1>
        <p className="p" style={{ marginTop: 12 }}>{body}</p>
      </div>
    </main>
  );
}

export function PublicPortfolio() {
  const { slug } = useParams();
  const [page, setPage] = useState(null);
  const [error, setError] = useState('');
  const track = useSiteTrack(slug, null, Boolean(page));
  usePageMeta(page?.seo?.title || (page ? `${page.brand} · homes` : ''), page?.seo?.description || page?.tagline || '');
  useEffect(() => {
    let gone = false;
    fetch(apiUrl(`/api/public/sites/${slug}`)).then(async (response) => {
      const data = await response.json().catch(() => ({}));
      if (gone) return;
      if (!response.ok) setError(data.error?.message || 'This website was not found.');
      else setPage(data.site);
    }).catch(() => { if (!gone) setError('The website could not be loaded.'); });
    return () => { gone = true; };
  }, [slug]);
  if (error) return <SiteMessage title="This site is not available." body={error} />;
  if (!page) return <main style={{ minHeight: '100vh', background: '#FBF8F2' }}><p className="p" style={{ padding: 24 }}>Loading the site…</p></main>;
  return (
    <main style={{ minHeight: '100vh', background: '#FAF8F4' }}>
      <PortfolioView page={page} track={track} />
      <p style={{ textAlign: 'center', fontSize: 11, color: '#8a8378', padding: '8px 16px 20px' }}>This page counts visits so {page.name.split(' ')[0]} can see which projects people open. Booking is the only step that saves your name and number.</p>
    </main>
  );
}

export function PublicProperty() {
  const { slug, propertySlug } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const track = useSiteTrack(slug, propertySlug, Boolean(data));
  usePageMeta(data ? `${data.property.name} · ${data.site.brand}` : '', data ? [data.property.typeLabel, data.property.priceFrom, data.site.name].filter(Boolean).join(' · ') : '');
  useEffect(() => {
    let gone = false;
    fetch(apiUrl(`/api/public/sites/${slug}/properties/${propertySlug}`)).then(async (response) => {
      const body = await response.json().catch(() => ({}));
      if (gone) return;
      if (!response.ok) setError(body.error?.message || 'This project was not found.');
      else setData(body);
    }).catch(() => { if (!gone) setError('The project could not be loaded.'); });
    return () => { gone = true; };
  }, [slug, propertySlug]);
  if (error) return <SiteMessage title="This project is not available." body={error} />;
  if (!data) return <main style={{ minHeight: '100vh', background: '#FAF8F4' }}><p className="p" style={{ padding: 24 }}>Loading the project…</p></main>;
  return <PropertyView page={data.site} property={data.property} track={track} />;
}

export function PublicBooking() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const propertySlug = params.get('property') || '';
  const [page, setPage] = useState(null);
  const [groups, setGroups] = useState([]);
  const [slot, setSlot] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const theme = page?.theme || { bg: '#1E2A24', fg: '#F4EFE6', font: 'Georgia, serif' };
  usePageMeta(page ? `Book a visit · ${page.brand}` : '', 'Book a free site visit.');
  useEffect(() => {
    metaClickIds();
    let gone = false;
    Promise.all([
      fetch(apiUrl(`/api/public/sites/${slug}`)).then((response) => response.json().then((body) => ({ ok: response.ok, body }))),
      fetch(apiUrl(`/api/public/sites/${slug}/slots`)).then((response) => response.json().then((body) => ({ ok: response.ok, body }))),
    ]).then(([site, times]) => {
      if (gone) return;
      if (!site.ok) setError(site.body.error?.message || 'This website is not published yet.');
      else setPage(site.body.site);
      if (times.ok) setGroups(times.body.slots || []);
    }).catch(() => { if (!gone) setError('The booking page could not be loaded.'); });
    return () => { gone = true; };
  }, [slug]);

  async function confirm(event) {
    event.preventDefault();
    setSending(true);
    setError('');
    try {
      const click = metaClickIds();
      const response = await fetch(apiUrl(`/api/public/sites/${slug}/book`), {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name,
          phone,
          startAt: slot,
          propertySlug: propertySlug || null,
          fbclid: click.fbclid || null,
          fbc: click.fbc || null,
          fbp: click.fbp || null,
        }),
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error?.message || 'The visit could not be booked.');
      const label = new Date(slot).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
      setDone(label);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  if (error && !page) return <SiteMessage title="Booking is not open." body={error} />;
  if (!page) return <main style={{ minHeight: '100vh', background: '#FAF8F4' }}><p className="p" style={{ padding: 24 }}>Loading times…</p></main>;
  const first = page.name.split(' ')[0];
  return (
    <main style={{ minHeight: '100vh', background: '#fff', color: '#1d1b18', display: 'flex', flexDirection: 'column' }}>
      <form onSubmit={confirm} style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ flex: 1, padding: '10px 18px', background: '#FAF8F4' }}>
          <button type="button" className="row g6" onClick={() => navigate(-1)} style={{ fontSize: 13, fontWeight: 700, color: '#555', height: 36 }}><span style={{ width: 16 }}><Glyph n="back" /></span>Back</button>
          {done ? (
            <div className="stack g12" style={{ alignItems: 'center', textAlign: 'center', paddingTop: 30 }}>
              <span className="site-check" style={{ background: theme.bg, color: theme.fg }}><Glyph n="check" /></span>
              <h1 style={{ fontFamily: theme.font, fontSize: 28 }}>See you {done}.</h1>
              <p style={{ fontSize: 14, color: '#666' }}>{first} will confirm the location. This visit is now on their calendar.</p>
            </div>
          ) : (
            <>
              <h1 style={{ fontFamily: theme.font, fontSize: 28, marginTop: 6, lineHeight: 1.05 }}>Book a site visit with {first}</h1>
              <p style={{ fontSize: 13, color: '#777', marginTop: 6 }}>Free · about an hour · no obligation</p>
              <div className="stack g12" style={{ marginTop: 16 }}>
                {groups.length === 0 ? <p className="p12">No open times in the next few days. Try again tomorrow.</p> : groups.map((group) => (
                  <div key={group.day}>
                    <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>{group.day}</div>
                    <div className="row g6 wrap">{group.slots.map((time) => {
                      const label = new Date(time).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
                      const on = slot === time;
                      return <button type="button" key={time} className="chip" onClick={() => setSlot(time)} style={{ height: 40, background: on ? theme.bg : '#fff', color: on ? theme.fg : '#333' }}>{label}</button>;
                    })}</div>
                  </div>
                ))}
                <label className="field"><span>Your name</span><input className="ni" value={name} onChange={(event) => setName(event.target.value)} required /></label>
                <label className="field"><span>WhatsApp number</span><input className="ni" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder={page.market === 'US' ? '+1' : '+91'} required /></label>
                {error ? <p className="err">{error}</p> : null}
              </div>
            </>
          )}
        </div>
        {!done ? <div style={{ padding: '10px 14px 20px', background: '#fff' }}><button className="btn full" disabled={!slot || sending} style={{ background: theme.bg, color: theme.fg }}>{sending ? 'Booking…' : 'Confirm visit'}</button></div> : null}
      </form>
    </main>
  );
}
