import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { routesFromTheRouteTable } from './rules/route-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-route-rules-'));

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(relative, source) {
  const file = path.join(root, 'src', relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, source);

  return file;
}

const findings = (relative, source) => routesFromTheRouteTable.check([fixture(relative, source)]);

const endpoint = "export const e = { list: GET({ path: '/ropa/exports/' }) };";

test('flags a typed-out route in a router config', () => {
  assert.equal(findings('routes/table.ts', "export const r = [{ path: '/ropa/exports' }];").length, 1);
});

test('skips an API path in a hyphen-named endpoint module', () => {
  assert.equal(findings('modules/ropa/api/ropa-endpoints.ts', endpoint).length, 0);
});

test('skips an API path in a dot-named endpoint module', () => {
  assert.equal(findings('modules/ropa/ropa.endpoints.ts', endpoint).length, 0);
});

test('skips an API path in any module api folder', () => {
  assert.equal(findings('modules/ropa/api/schemas.ts', endpoint).length, 0);
});

test('still flags navigate() with a typed-out path inside an endpoint module', () => {
  const source = "export function go(navigate) { navigate('/ropa/exports'); }";

  assert.equal(findings('modules/dsar/api/dsar-endpoints.ts', source).length, 1);
});
