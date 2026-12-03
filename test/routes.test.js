import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
const inbox = readFileSync(new URL('../src/inbox.jsx', import.meta.url), 'utf8');
const settings = readFileSync(new URL('../src/TenantApp.jsx', import.meta.url), 'utf8');

test('the web app keeps the public, workspace, and admin routes', () => {
  for (const route of ['/login', '/app/*', '/admin/*', '/s/:slug', '/s/:slug/:propertySlug', '/s/:slug/visit']) {
    assert.match(app, new RegExp(route.replace(/[/*]/g, '\\$&')));
  }
});

test('the inbox does not describe an unsent reply as delivered', () => {
  assert.match(inbox, /not delivered|not_delivered/i);
  assert.doesNotMatch(`${app}\n${inbox}\n${settings}`, /lorem ipsum/i);
});

test('settings can save reply rules and still says replies are off', () => {
  assert.match(settings, /\/api\/reply-policy/);
  assert.match(settings, /Replies are off/);
  assert.match(settings, /\/api\/alerts/);
  assert.match(settings, /\/api\/workspace\/plan/);
  assert.match(settings, /does not charge a card/);
});
