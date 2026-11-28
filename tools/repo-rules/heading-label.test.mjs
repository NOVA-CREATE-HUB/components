import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { noHeadingRestatingFieldLabel, noInlineEditableListRows } from './rules/heading-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-heading-label-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(source) {
  const file = path.join(root, `case-${index++}.tsx`);
  fs.writeFileSync(file, source);

  return file;
}

const labels = (source) => noHeadingRestatingFieldLabel.check([fixture(source)]);

test('flags a heading its own field label repeats', () => {
  const found = labels(
    'export const X = () => <div><p>{copy.controls}</p><div><Field><FieldLabel>{copy.controls}</FieldLabel></Field></div></div>;',
  );

  assert.equal(found.length, 1);
  assert.match(found[0].message, /copy\.controls/);
});

test('flags literal text repeated the same way', () => {
  const found = labels(
    'export const X = () => <div><h3>Controls</h3><Field><FieldLabel>Controls</FieldLabel></Field></div>;',
  );

  assert.equal(found.length, 1);
});

test('allows a heading that says something other than the label', () => {
  const found = labels(
    'export const X = () => <div><p>{copy.section}</p><Field><FieldLabel>{copy.controls}</FieldLabel></Field></div>;',
  );

  assert.equal(found.length, 0);
});

test('allows a label with no heading above it', () => {
  assert.equal(labels('export const X = () => <Field><FieldLabel>{copy.controls}</FieldLabel></Field>;').length, 0);
});

const rows = (source) => noInlineEditableListRows.check([fixture(source)]);

test('flags a mapped row that draws an input and a remove button', () => {
  const found = rows(
    'export const X = () => <ul>{items.map((item) => <li key={item.id}><Input value={item.name} /><RemoveButton label="x" /></li>)}</ul>;',
  );

  assert.equal(found.length, 1);
});

test('allows mapped rows with no inputs, and a lone input', () => {
  assert.equal(
    rows('export const X = () => <ul>{items.map((item) => <ListItem key={item.id} title={item.name} trailing={<RemoveButton label="x" />} />)}</ul>;').length,
    0,
  );
  assert.equal(rows('export const X = () => <Input value="a" />;').length, 0);
});
