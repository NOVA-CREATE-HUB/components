import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { corporateCopyRegister, shortStructureNames } from './rules/copy-register-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-copy-register-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(name, source) {
  const dir = path.join(root, `case-${index++}`);
  fs.mkdirSync(dir);
  const file = path.join(dir, name);
  fs.writeFileSync(file, source);

  return file;
}

const labels = (body) => corporateCopyRegister.check([fixture('labels.ts', `export const L = { ${body} };`)]);

test('flags chatty address in a labels file and allows a plain you', () => {
  const found = labels("title: 'Needs you'");
  assert.equal(found.length, 1);
  assert.match(found[0].message, /chatty or first-person/);
  assert.equal(labels("a: 'Nothing is waiting on you.'").length, 1);
  assert.equal(labels("a: 'You do not have permission to view this page.', b: 'Your submissions'").length, 0);
});

test('flags first person, colloquial words, contractions and exclamation marks', () => {
  assert.equal(labels("a: 'We could not save'").length, 1);
  assert.equal(labels("a: 'Oops, that failed'").length, 1);
  assert.equal(labels("a: 'The record can\\'t be saved'").length, 1);
  assert.equal(labels("a: 'Saved!'").length, 1);
});

test('allows impersonal, precise copy', () => {
  assert.equal(labels("a: 'Pending review', b: 'No items are pending.', c: 'Select a size for the risk matrix.'").length, 0);
});

test('reads template literals and ignores property names and types', () => {
  assert.equal(labels('a: (n: number) => `We found ${n} items`').length, 1);
  const file = fixture('labels.ts', "export const your = { you: 1 }; type T = 'your' | 'we'; export const L = { your: 'Owner' };");
  assert.equal(corporateCopyRegister.check([file]).length, 0);
});

test('reads JSX text and copy props in a component file', () => {
  const tsx = fixture(
    'Panel.tsx',
    "export const P = () => <section title=\"Your queue\"><p>Nothing is waiting on you.</p><b className=\"your-class\" /></section>;",
  );

  assert.equal(corporateCopyRegister.check([tsx]).length, 1);
});

test('ignores strings in a component that are not copy props', () => {
  const tsx = fixture('Panel.tsx', "export const P = () => <section className=\"you we\" data-x=\"your\" />;");
  assert.equal(corporateCopyRegister.check([tsx]).length, 0);
});

test('warns on a structure name past 24 characters and allows short ones', () => {
  const long = fixture('labels.ts', "export const L = { steps: { a: 'Organisation', b: 'Existing controls environment' } };");
  const found = shortStructureNames.check([long]);
  assert.equal(found.length, 1);
  assert.match(found[0].message, /29 characters/);
  assert.equal(shortStructureNames.check([fixture('labels.ts', "export const L = { steps: { a: 'Environment' } };")]).length, 0);
  const sentence = fixture('labels.ts', "export const L = { sections: { empty: 'No assessment questions are configured for this section.' } };");
  assert.equal(shortStructureNames.check([sentence]).length, 0);
});
