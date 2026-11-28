import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const harness = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.mjs');

/** Runs no-lucide-icons in a throwaway repo holding `files`, and returns its exit code and output. */
function run(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'icon-rules-'));

  for (const [name, text] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), text);
  }

  try {
    return { code: 0, out: execFileSync('node', [harness, '--rule', 'no-lucide-icons'], { cwd: dir, encoding: 'utf8' }) };
  } catch (error) {
    return { code: error.status, out: `${error.stdout}${error.stderr}` };
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

test('a lucide-react import in source or a docs page, and a declaration in package.json, fail', () => {
  const { code, out } = run({
    'package.json': JSON.stringify({ name: 'app', peerDependencies: { 'lucide-react': '>=1.0.0' } }, null, 2),
    'src/Card.tsx': 'import { Check } from "lucide-react";\nexport const Card = () => <Check />;\n',
    'demo/docs/pages/card.mdx': "import { X } from 'lucide-react/icons/x';\n",
  });

  assert.notEqual(code, 0);
  assert.match(out, /package\.json:\d+ +lucide-react is declared in peerDependencies/);
  assert.match(out, /src\/Card\.tsx:1 +imports lucide-react/);
  assert.match(out, /demo\/docs\/pages\/card\.mdx:1 +imports lucide-react/);
});

test('Phosphor icons pass', () => {
  const { code, out } = run({
    'package.json': JSON.stringify({ name: 'app', dependencies: { '@phosphor-icons/react': '^2.1.10' } }, null, 2),
    'src/Card.tsx': 'import { CheckIcon } from "@phosphor-icons/react/ssr";\nexport const Card = () => <CheckIcon />;\n',
  });

  assert.equal(code, 0, out);
});
