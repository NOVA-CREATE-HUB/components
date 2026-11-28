import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { pickHeaderFile } from './rules/shell-rules.mjs';

const RULES = pathToFileURL(path.join(path.dirname(fileURLToPath(import.meta.url)), 'rules', 'shell-rules.mjs')).href;

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-shell-rules-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

/** A throwaway app: `files` maps a path under `src/` to its source. */
function app(files) {
  const dir = path.join(root, `case-${index++}`);

  for (const [relative, source] of Object.entries(files)) {
    const file = path.join(dir, 'src', relative);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, source);
  }

  return dir;
}

/** Runs `app-header-complete` over a fixture app, from that app's root as the harness does. */
function findings(dir) {
  const script = `import(${JSON.stringify(RULES)}).then((m) => process.stdout.write(JSON.stringify(m.appHeaderComplete.check())))`;

  return JSON.parse(execFileSync(process.execPath, ['--input-type=module', '-e', script], { cwd: dir, encoding: 'utf8' }));
}

const fullShell = `export function AdminLayout() {
  return (
    <AppLayout header={<AppHeader><AppHeaderSearch /><AppHeaderNotifications /><Launchpad /><ProfilePopover /></AppHeader>} />
  );
}`;

const testFixture = `it('shows one trail', () => { render(<AppHeader><Breadcrumb /></AppHeader>); });`;

const partialHeader = 'export const Bare = () => <AppHeader><Breadcrumb /></AppHeader>;';

const pick = (files) => {
  const sources = new Map(Object.entries(files));

  return pickHeaderFile([...sources.keys()], (f) => sources.get(f));
};

test('skips test files when picking the header file', () => {
  assert.equal(
    pick({
      'src/features/dashboard/__tests__/OneBreadcrumbTrail.test.tsx': testFixture,
      'src/features/dashboard/Trail.spec.tsx': testFixture,
      'src/features/dashboard/__tests__/fixtures/Shell.tsx': testFixture,
      'src/layouts/AdminLayout.tsx': fullShell,
    }),
    'src/layouts/AdminLayout.tsx',
  );
});

test('prefers the file that also renders AppLayout', () => {
  assert.equal(
    pick({ 'src/components/Bare.tsx': partialHeader, 'src/layouts/AdminLayout.tsx': fullShell }),
    'src/layouts/AdminLayout.tsx',
  );
});

test('falls back to the first header file when none renders AppLayout', () => {
  assert.equal(pick({ 'src/a/Header.tsx': partialHeader, 'src/b/Other.tsx': partialHeader }), 'src/a/Header.tsx');
  assert.equal(pick({ 'src/a/__tests__/Header.test.tsx': testFixture }), null);
});

test('reports nothing for a complete shell sorted after a test that renders AppHeader', () => {
  const dir = app({
    'features/dashboard/__tests__/OneBreadcrumbTrail.test.tsx': testFixture,
    'layouts/AdminLayout.tsx': fullShell,
  });

  assert.deepEqual(findings(dir), []);
});

test('still reports the parts a real shell is missing', () => {
  const dir = app({ 'layouts/AdminLayout.tsx': 'export const L = () => <AppLayout header={<AppHeader><Launchpad /></AppHeader>} />;' });

  assert.deepEqual(
    findings(dir).map((f) => f.message),
    ['the app header has no search control', 'the app header has no notifications widget', 'the app header has no ProfilePopover'],
  );
});
