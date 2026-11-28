import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { fieldFitsMeaning } from './rules/field-fit-rules.mjs';

// The rule checks only changed lines unless told otherwise; a fixture is not in any diff.
process.argv.push('--full');

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-field-fit-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(source) {
  const file = path.join(root, `case-${index++}.tsx`);
  fs.writeFileSync(file, source);

  return file;
}

const fields = (list) => `const fields = [${list}]; export const X = () => null;`;

const findings = (source) => fieldFitsMeaning.check([fixture(source)]);

test('flags a period typed as text', () => {
  const found = findings(fields("{ name: 'period_label', label: 'Period', required: true }"));
  assert.equal(found.length, 1);
  assert.match(found[0].message, /reporting period/);
});

test('allows a period field that is a period picker', () => {
  assert.equal(findings(fields("{ name: 'period_label', label: 'Period', kind: 'period' }")).length, 0);
});

test('does not read a period type as a period', () => {
  assert.equal(findings(fields("{ name: 'period_type', label: 'Period type', kind: 'select' }")).length, 0);
});

test('flags an email with no email kind and allows one with it', () => {
  assert.equal(findings(fields("{ name: 'subject_email', label: 'Email' }")).length, 1);
  assert.equal(findings(fields("{ name: 'subject_email', label: 'Email', kind: 'email' }")).length, 0);
});

test('flags a number of days with no unit and allows one with a unit', () => {
  assert.equal(findings(fields("{ name: 'planned_days', label: 'Planned days', kind: 'number' }")).length, 1);
  assert.equal(findings(fields("{ name: 'planned_days', label: 'Planned days', kind: 'number', unit: 'days' }")).length, 0);
});

test('flags a percentage typed as a plain number', () => {
  assert.equal(findings(fields("{ name: 'sample_percent', label: 'Sample', kind: 'number' }")).length, 1);
  assert.equal(findings(fields("{ name: 'sample_percent', label: 'Sample', kind: 'percent' }")).length, 0);
});

test('flags a person and a choice typed as text', () => {
  assert.equal(findings(fields("{ name: 'auditee', label: 'Auditee' }")).length, 1);
  assert.equal(findings(fields("{ name: 'channel', label: 'Channel' }")).length, 1);
  assert.equal(findings(fields("{ name: 'owner', label: 'Owner', kind: 'combobox' }")).length, 0);
});

test('does not call a textarea of prose a list', () => {
  assert.equal(findings(fields("{ name: 'recipients', label: 'Recipients', kind: 'textarea' }")).length, 0);
  assert.equal(findings(fields("{ name: 'recipients', label: 'Recipients' }")).length, 1);
});

test('does not read "ends at" as a moment', () => {
  const source = '<Input aria-label={COPY.bandEndsAt} value={x} />';
  assert.equal(findings(`export const X = () => ${source};`).length, 0);
  assert.equal(findings("export const X = () => <Input aria-label={COPY.observedAt} value={x} />;").length, 1);
});

test('flags a native datetime-local input', () => {
  const found = findings('export const X = () => <Input type="datetime-local" value={x} />;');
  assert.equal(found.length, 1);
  assert.match(found[0].message, /DateTimeSelector/);
});

test('allows an input that already shows its unit', () => {
  assert.equal(
    findings('export const X = () => <Input type="number" aria-label={COPY.retentionDays} trailingIcon={<UnitSuffix>days</UnitSuffix>} />;').length,
    0,
  );
});

test('flags a number input that reads as a unit with none', () => {
  assert.equal(findings('export const X = () => <Input type="number" aria-label={COPY.retentionDays} />;').length, 1);
});

test('flags a comma-separated split in a form file', () => {
  assert.equal(findings("export const X = () => <Input value={v} onChange={(e) => set(e.target.value.split(','))} />;").length, 1);
});
