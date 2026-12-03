import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from './api.js';
import { PortfolioView } from './publicSite.jsx';
import { Glyph, Tog } from './ui.jsx';

const SECTION_LABELS = [
  ['hero', 'Hero and tagline'],
  ['properties', 'Featured properties'],
  ['about', 'About me'],
  ['areas', 'Areas'],
  ['reviews', 'Reviews'],
  ['calculator', 'Loan calculator'],
  ['contact', 'Contact'],
];

function splitList(value) {
  return String(value || '').split(',').map((item) => item.trim()).filter(Boolean);
}

function formFrom(site) {
  return {
    themeKey: site.theme?.k || 'forest',
    headline: site.headline || '',
    tagline: site.tagline || '',
    about: site.about || '',
    languages: (site.languages || []).join(', '),
    licenceNo: site.licenceNo || '',
    yearsLabel: site.yearsLabel || '',
    areas: (site.areas || []).join(', '),
    whatsapp: site.whatsapp || '',
    reviewQuote: site.review?.quote || '',
    reviewAuthor: site.review?.author || '',
    reviewRating: site.review?.rating || '',
    reviewCount: site.review?.count ?? '',
    sections: site.sections,
    customDomain: site.customDomain || '',
    seoTitle: site.seo?.title || '',
    seoDescription: site.seo?.description || '',
  };
}

function payload(form) {
  return {
    themeKey: form.themeKey,
    headline: form.headline,
    tagline: form.tagline,
    about: form.about,
    languages: splitList(form.languages),
    licenceNo: form.licenceNo,
    yearsLabel: form.yearsLabel,
    areas: splitList(form.areas),
    whatsapp: form.whatsapp,
    reviewQuote: form.reviewQuote,
    reviewAuthor: form.reviewAuthor,
    reviewRating: form.reviewRating,
    reviewCount: form.reviewCount === '' ? null : Number(form.reviewCount),
    sections: form.sections,
    customDomain: form.customDomain,
    seoTitle: form.seoTitle,
    seoDescription: form.seoDescription,
  };
}

export function DeskSite({ write, onNotice, query, setQuery }) {
  const navigate = useNavigate();
  const [site, setSite] = useState(null);
  const [form, setForm] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let gone = false;
    api('/api/site').then((data) => {
      if (gone) return;
      setSite(data.site);
      setForm(formFrom(data.site));
    }).catch((err) => { if (!gone) setError(err.message); });
    return () => { gone = true; };
  }, []);

  if (error && !form) return <p className="p" style={{ padding: 28 }}>{error}</p>;
  if (!site || !form) return <p className="p" style={{ padding: 28 }}>Loading the website…</p>;

  const themes = site.themes?.length ? site.themes : [site.theme];
  const theme = themes.find((item) => item.k === form.themeKey) || site.theme;
  const preview = {
    ...site,
    theme,
    headline: form.headline || site.headline,
    tagline: form.tagline,
    about: form.about,
    languages: splitList(form.languages),
    licenceNo: form.licenceNo,
    yearsLabel: form.yearsLabel,
    areas: splitList(form.areas),
    whatsapp: form.whatsapp,
    sections: form.sections,
    review: form.reviewQuote ? { quote: form.reviewQuote, author: form.reviewAuthor, rating: form.reviewRating, count: form.reviewCount } : null,
    properties: (site.properties || []).filter((property) => property.status === 'live'),
  };
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  async function publish() {
    setSaving(true);
    setError('');
    try {
      const data = await api('/api/site/publish', { method: 'POST', body: payload(form) });
      setSite(data.site);
      setForm(formFrom(data.site));
      onNotice(`Published. The public page is /s/${data.site.slug}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <div className="dtop">
        <h1>Website</h1>
        <span className="m9">{site.host}</span>
        {site.published ? <a className="btn soft sm" href={`/s/${site.slug}`} target="_blank" rel="noreferrer">Preview</a> : <span className="m9">Not published</span>}
        {write ? <button className="btn pri sm" type="button" disabled={saving} onClick={publish}>{saving ? 'Publishing…' : 'Publish'}</button> : null}
        <form className="dsearch" onSubmit={(event) => { event.preventDefault(); navigate('/app/enquiries'); }}>
          <Glyph n="search" s={16} />
          <input aria-label="Search leads and properties" placeholder="Search leads, properties…" value={query || ''} onChange={(event) => { setQuery?.(event.target.value); navigate('/app/enquiries'); }} />
        </form>
      </div>
      <div className="dpad dgrid split" style={{ gridTemplateColumns: '320px 1fr', alignItems: 'start' }}>
        <div className="stack g12">
          <div className="kpi">
            <b>Theme</b>
            <div className="dgrid" style={{ gridTemplateColumns: '1fr 1fr', marginTop: 10 }}>
              {themes.map((item) => (
                <button type="button" key={item.k} disabled={!write} onClick={() => setForm({ ...form, themeKey: item.k })} style={{ borderRadius: 14, padding: 4, boxShadow: form.themeKey === item.k ? '0 0 0 2px var(--ink)' : 'none' }}>
                  <div style={{ height: 56, borderRadius: 10, background: item.bg, position: 'relative' }}><span style={{ position: 'absolute', right: 8, bottom: 8, width: 12, height: 12, borderRadius: '50%', background: item.ac }} /></div>
                  <div style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{item.n}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="list">
            {SECTION_LABELS.map(([key, label]) => (
              <div key={key} className="li" style={{ minHeight: 46 }}>
                <div className="lt"><b style={{ fontWeight: 700 }}>{label}</b></div>
                <Tog on={form.sections[key] !== false} label={label} onClick={() => write && setForm({ ...form, sections: { ...form.sections, [key]: !form.sections[key] } })} />
              </div>
            ))}
          </div>
          <div className="kpi">
            <div className="row between"><b>Custom domain</b><span className="tag">Elite</span></div>
            {site.domainAllowed ? (
              <label className="field"><span>Domain</span><input className="ni" value={form.customDomain} onChange={set('customDomain')} placeholder="homes.example.com" disabled={!write} /></label>
            ) : <p className="p12" style={{ marginTop: 8 }}>Elite workspaces can attach their own domain. Visitors use {site.host}.</p>}
            {site.customDomain && site.domainStatus === 'pending' ? <p className="p12" style={{ marginTop: 8 }}>DNS is not verified. Point a CNAME for {site.customDomain} to {site.host}. The live address is still /s/{site.slug}.</p> : null}
          </div>
          <div className="kpi">
            <div className="m9">Site · {site.analytics?.days || 30} days</div>
            <div className="row g20" style={{ marginTop: 8 }}>
              <div><div className="d d24">{site.analytics?.visits ?? 0}</div><div className="m9">Visits</div></div>
              <div><div className="d d24">{site.analytics?.enquiries ?? 0}</div><div className="m9">Enquiries</div></div>
            </div>
            {site.analytics?.topProjects?.length ? <div className="stack g6" style={{ marginTop: 12 }}>{site.analytics.topProjects.map((project) => <div key={project.id} className="row between"><span className="p12">{project.name}</span><b>{project.visits}</b></div>)}</div> : null}
          </div>
          <div className="kpi">
            <b>Words on the site</b>
            <label className="field"><span>Headline</span><input className="ni" value={form.headline} onChange={set('headline')} disabled={!write} /></label>
            <label className="field"><span>Tagline</span><input className="ni" value={form.tagline} onChange={set('tagline')} disabled={!write} /></label>
            <label className="field"><span>About</span><textarea className="ni" style={{ height: 96, paddingTop: 10 }} value={form.about} onChange={set('about')} disabled={!write} /></label>
            <label className="field"><span>Areas, comma separated</span><input className="ni" value={form.areas} onChange={set('areas')} disabled={!write} /></label>
            <label className="field"><span>Languages</span><input className="ni" value={form.languages} onChange={set('languages')} disabled={!write} /></label>
            <label className="field"><span>Licence</span><input className="ni" value={form.licenceNo} onChange={set('licenceNo')} disabled={!write} /></label>
            <label className="field"><span>Years</span><input className="ni" value={form.yearsLabel} onChange={set('yearsLabel')} disabled={!write} /></label>
            <label className="field"><span>WhatsApp</span><input className="ni" value={form.whatsapp} onChange={set('whatsapp')} disabled={!write} /></label>
            <label className="field"><span>Review quote</span><input className="ni" value={form.reviewQuote} onChange={set('reviewQuote')} disabled={!write} /></label>
            <label className="field"><span>Review author</span><input className="ni" value={form.reviewAuthor} onChange={set('reviewAuthor')} disabled={!write} /></label>
            <label className="field"><span>SEO title</span><input className="ni" value={form.seoTitle} onChange={set('seoTitle')} disabled={!write} /></label>
            <label className="field"><span>SEO description</span><input className="ni" value={form.seoDescription} onChange={set('seoDescription')} disabled={!write} /></label>
          </div>
          {error ? <p className="err">{error}</p> : null}
        </div>
        <div style={{ background: '#fff', borderRadius: 24, overflow: 'hidden', boxShadow: 'var(--sh-demo)' }}>
          <div className="row g6" style={{ padding: '10px 14px', background: '#F1EEE7' }}><span className="dot" style={{ '--c': '#ddd' }} /><span className="dot" style={{ '--c': '#ddd' }} /><span className="dot" style={{ '--c': '#ddd' }} /><span className="m9 grow" style={{ textAlign: 'center' }}>{site.customDomain || site.host}</span></div>
          <PortfolioView page={preview} wide interactive={false} />
        </div>
      </div>
    </>
  );
}
