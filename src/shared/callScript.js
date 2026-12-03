export const CALL_DISPOSITIONS = [
  { k: 'connected', n: 'Connected · counselled', keys: '1' },
  { k: 'no_answer', n: 'No answer', keys: '2' },
  { k: 'busy', n: 'Busy · call later', keys: '3' },
  { k: 'wrong_no', n: 'Wrong number', keys: '4' },
  { k: 'not_interested', n: 'Not interested', keys: '5' },
  { k: 'demo_fixed', n: 'Demo fixed', keys: '6' },
  { k: 'fee_sent', n: 'Fee plan sent', keys: '7' },
  { k: 'callback', n: 'Asked for callback', keys: '8' },
];

export const DEFAULT_SCRIPT_TITLE = 'Discovery script';

export const DEFAULT_SCRIPT_STEPS = [
  { label: 'Confirm who you are speaking with', text: 'Am I speaking with {firstName}?' },
  { label: 'Confirm interest', text: 'Confirm what they asked about: {need}' },
  { label: 'Campaign context', text: 'This enquiry came from {campaign}.' },
  { label: 'Budget', text: 'What budget works for them? Noted budget: {budget}' },
  { label: 'Next step', text: 'Offer two demo slots, or send the fee plan.' },
];

export const LEAD_STAGE_LABELS = {
  new: 'New',
  talking: 'Talking',
  visit: 'Visit booked',
  visited: 'Visited',
  negotiation: 'Negotiation',
  won: 'Won',
  lost: 'Lost',
};

export function resolveDisposition(input = {}) {
  const keyRaw = String(input.dispositionKey || input.key || '').trim();
  const labelRaw = String(input.disposition || input.label || '').trim();
  const byKey = CALL_DISPOSITIONS.find((item) => item.k === keyRaw);
  if (byKey) return { dispositionKey: byKey.k, disposition: byKey.n };
  const byLabel = CALL_DISPOSITIONS.find((item) => item.n === labelRaw);
  if (byLabel) return { dispositionKey: byLabel.k, disposition: byLabel.n };
  return {
    dispositionKey: keyRaw || null,
    disposition: labelRaw || '',
  };
}

export function stepSubfields(step) {
  const fields = Array.isArray(step?.fields) ? step.fields : [];
  return fields
    .map((field) => ({
      label: String(field?.label || field?.k || '').trim().slice(0, 80),
      token: String(field?.token || '').trim().slice(0, 48),
    }))
    .filter((field) => field.label)
    .slice(0, 8);
}

export const CORE_SCRIPT_PLACEHOLDERS = [
  { token: 'name', label: 'Name' },
  { token: 'firstName', label: 'First name' },
  { token: 'phone', label: 'Phone' },
  { token: 'email', label: 'Email' },
  { token: 'campaign', label: 'Campaign' },
  { token: 'need', label: 'Need' },
  { token: 'budget', label: 'Budget' },
  { token: 'stage', label: 'Stage' },
  { token: 'source', label: 'Source' },
  { token: 'owner', label: 'Owner' },
];

export function slugifyToken(value) {
  return String(value || '')
    .trim()
    .replace(/([a-z])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
    .slice(0, 48);
}

export function fieldTokenCandidates(field) {
  const tokens = [];
  const key = slugifyToken(field?.key || '');
  const label = slugifyToken(field?.label || '');
  if (key) tokens.push(key);
  if (label && label !== key) tokens.push(label);
  return tokens;
}

export function placeholdersFromSheetFields(fields = []) {
  const seen = new Set();
  const out = [];
  for (const field of fields || []) {
    const label = String(field?.label || field?.key || '').trim();
    if (!label) continue;
    const token = slugifyToken(field?.key || field?.label);
    if (!token || seen.has(token)) continue;
    if (CORE_SCRIPT_PLACEHOLDERS.some((item) => item.token === token)) continue;
    seen.add(token);
    out.push({ token, label: label.slice(0, 80) });
  }
  return out;
}

export function leadValueMap(lead = {}, stageName) {
  const name = String(lead.name || '').trim();
  const firstName = name.split(/\s+/)[0] || name;
  const map = {
    name: name || '—',
    firstName: firstName || '—',
    phone: lead.phone || '—',
    email: lead.email || '—',
    campaign: lead.sourceDetail || lead.campaign || '—',
    need: lead.need || '—',
    budget: lead.budget || '—',
    stage: stageName || lead.stage || '—',
    source: lead.source || '—',
    owner: lead.ownerName || '—',
  };
  for (const field of lead.fields || lead.sheetFields || []) {
    const value = String(field?.value ?? '').trim() || '—';
    for (const token of fieldTokenCandidates(field)) {
      if (!map[token] || map[token] === '—') map[token] = value;
    }
  }
  return map;
}

export function renderScriptText(text, lead, stageName) {
  const map = leadValueMap(lead, stageName);
  return String(text || '').replace(/\{([a-zA-Z0-9_]+)\}/g, (_, raw) => {
    const key = slugifyToken(raw) || String(raw || '').toLowerCase();
    const value = map[key] ?? map[raw];
    return value == null || value === '' ? '—' : String(value);
  });
}

export function renderScriptSteps(steps, lead, stageName) {
  return (Array.isArray(steps) ? steps : []).map((step) => ({
    label: renderScriptText(step.label || step.k || '', lead, stageName),
    text: renderScriptText(step.text || step.q || step.body || '', lead, stageName),
  }));
}
