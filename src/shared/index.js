export {
  CALL_DISPOSITIONS,
  CORE_SCRIPT_PLACEHOLDERS,
  DEFAULT_SCRIPT_STEPS,
  DEFAULT_SCRIPT_TITLE,
  LEAD_STAGE_LABELS,
  fieldTokenCandidates,
  leadValueMap,
  placeholdersFromSheetFields,
  renderScriptSteps,
  renderScriptText,
  resolveDisposition,
  slugifyToken,
  stepSubfields,
} from './callScript.js';

export const ROLES = ['tenant_admin', 'manager', 'counsellor'];

export const ROLE_LABELS = {
  tenant_admin: 'Admin',
  manager: 'Manager',
  counsellor: 'Counsellor',
};

export function roleLabel(role) {
  return ROLE_LABELS[role] || (role === 'agent' ? 'Counsellor' : String(role || '').replace('_', ' '));
}

export const PERMISSION_GROUPS = [
  {
    group: 'Enquiries & Leads',
    items: [
      { key: 'leads.view', label: 'View enquiries', desc: 'Open Enquiries and Today dashboard' },
      { key: 'leads.view_all', label: 'See all company leads', desc: 'Off = see only assigned leads (and own team for managers)' },
      { key: 'leads.create', label: 'Add & edit enquiries', desc: 'Create leads, log calls, notes and move stages' },
      { key: 'leads.assign', label: 'Assign leads', desc: 'Assign leads in Lead pool and bulk assign to team' },
      { key: 'leads.delete', label: 'Delete / archive leads', desc: 'Archive enquiries from the workspace' },
      { key: 'leads.private_notes', label: 'Private notes', desc: 'View and edit manager-only private notes' },
    ],
  },
  {
    group: 'Work & Channels',
    items: [
      { key: 'followups.manage', label: 'Follow-ups', desc: 'View and schedule follow-ups' },
      { key: 'demos.manage', label: 'Demo classes', desc: 'View and book demo classes or visits' },
      { key: 'fees.view', label: 'Fees & enrolment', desc: 'View fees and enrolment pipeline' },
      { key: 'inbox.access', label: 'Inbox & messages', desc: 'View and reply to customer threads' },
    ],
  },
  {
    group: 'Team',
    items: [
      { key: 'team.manage', label: 'Manage team & counsellors', desc: 'Add counsellors to own team and manage their access', managerOnly: true },
    ],
  },
  {
    group: 'Configure',
    items: [
      { key: 'courses.manage', label: 'Courses & batches', desc: 'View, add and delete courses and batches' },
      { key: 'scripts.manage', label: 'Call scripts', desc: 'Create and edit campaign call scripts' },
      { key: 'settings.manage', label: 'Channels, Sheets & Settings', desc: 'Connect channels, Google Sheets, fields and workspace settings' },
    ],
  },
];

export const ALL_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) => group.items.map((item) => item.key));
export const COUNSELLOR_ALLOWED_PERMISSIONS = PERMISSION_GROUPS.flatMap((group) => group.items.filter((item) => !item.managerOnly).map((item) => item.key));

export const DEFAULT_MANAGER_PERMISSIONS = [
  'leads.view',
  'leads.create',
  'leads.assign',
  'leads.private_notes',
  'followups.manage',
  'demos.manage',
  'fees.view',
  'inbox.access',
  'team.manage',
];

export const DEFAULT_COUNSELLOR_PERMISSIONS = [
  'leads.view',
  'leads.create',
  'followups.manage',
  'demos.manage',
  'inbox.access',
];

export function normalizePermissions(role, rawPermissions) {
  if (role === 'super_admin' || role === 'tenant_admin') return [...ALL_PERMISSIONS];
  const allowed = role === 'counsellor' ? COUNSELLOR_ALLOWED_PERMISSIONS : ALL_PERMISSIONS;
  if (!Array.isArray(rawPermissions)) {
    return role === 'manager' ? [...DEFAULT_MANAGER_PERMISSIONS] : [...DEFAULT_COUNSELLOR_PERMISSIONS];
  }
  const set = new Set(rawPermissions.filter((key) => allowed.includes(key)));
  return allowed.filter((key) => set.has(key));
}

export function hasPermission(actor, permission) {
  if (!actor) return false;
  if (actor.isSuperAdmin || actor.role === 'super_admin' || actor.role === 'tenant_admin') return true;
  const perms = Array.isArray(actor.permissions)
    ? actor.permissions
    : normalizePermissions(actor.role, actor.permissions);
  return perms.includes(permission);
}

const GRANTS = {
  'workspace.view': ['tenant_admin', 'manager', 'counsellor', 'agent', 'viewer'],
  'workspace.write': ['tenant_admin', 'manager', 'counsellor', 'agent'],
  'workspace.manage': ['tenant_admin', 'manager'],
  'workspace.admin': ['tenant_admin'],
  'platform.admin': ['super_admin'],
};

export function can(role, permission) {
  return (GRANTS[permission] || []).includes(role);
}

export const LEAD_STAGES = ['new', 'talking', 'visit', 'visited', 'negotiation', 'won', 'lost'];

export const THREAD_STATUSES = ['new', 'queued', 'replied', 'booked', 'handoff', 'agent_replied'];

export function assertSameTenant(resourceTenantId, authTenantId) {
  if (!authTenantId || String(resourceTenantId) !== String(authTenantId)) {
    const error = new Error('You cannot access another workspace.');
    error.status = 403;
    error.code = 'tenant_forbidden';
    throw error;
  }
}
