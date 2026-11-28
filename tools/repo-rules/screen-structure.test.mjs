import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { statusDistributionIsChart, tabCountsUseBadge } from './ui-rules.mjs';
import overlayRules from './rules/overlay-rules.mjs';
import routeRules from './rules/route-rules.mjs';
import tabRules from './rules/tab-rules.mjs';

const linkedRecordsAreTabs = tabRules.find((rule) => rule.id === 'linked-records-are-tabs');

const pageFormOwnsItsRoute = routeRules.find((rule) => rule.id === 'page-form-owns-its-route');

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-screen-rules-'));

let fixtureIndex = 0;

after(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

function fixture(source, name = `case-${fixtureIndex++}.tsx`) {
  const file = path.join(fixtureRoot, name);
  fs.writeFileSync(file, source);

  return file;
}

test('rejects a list drawn once per group down the card', () => {
  const file = fixture(
    'export function Card2() { return <DetailSection>{targets.map((t) => <div key={t}><h3>{t}</h3><LinkedRecords items={[]} empty="none" /></div>)}</DetailSection>; }',
  );

  assert.equal(linkedRecordsAreTabs.check([file]).length, 1);
});

test('rejects two lists stacked in one card', () => {
  const file = fixture(
    'export function Page() { return <DetailSection><LinkedRecords items={a} empty="a" /><LinkedRecords items={b} empty="b" /></DetailSection>; }',
  );

  assert.equal(linkedRecordsAreTabs.check([file]).length, 2);
});

test('allows two lists in two cards', () => {
  const file = fixture(
    'export function Page() { return <><DetailSection><LinkedRecords items={a} empty="a" /></DetailSection><DetailSection><LinkedRecords items={b} empty="b" /></DetailSection></>; }',
  );

  assert.equal(linkedRecordsAreTabs.check([file]).length, 0);
});

test('allows a list per group when each group is a tab item', () => {
  const file = fixture(
    'export function Card2() { return <DetailTabs label="x" items={targets.map((t) => ({ id: t, label: t, panel: <LinkedRecords items={[]} empty="none" /> }))} />; }',
  );

  assert.equal(linkedRecordsAreTabs.check([file]).length, 0);
});

test('allows lists inside TabsContent panels', () => {
  const file = fixture(
    'export function Page() { return <Tabs><TabsContent value="a"><LinkedRecords items={a} empty="a" /></TabsContent><TabsContent value="b"><LinkedRecords items={b} empty="b" /></TabsContent></Tabs>; }',
  );

  assert.equal(linkedRecordsAreTabs.check([file]).length, 0);
});

test('rejects a page form mounted over its register', () => {
  const form = fixture('export function Component() { return <FormPage presentation="page" title="New" />; }', 'NewForm.tsx');
  fixture('export function Component() { return null; }', 'Register.tsx');

  const routes = fixture(
    `const route = { lazy: modalOver(() => import('./Register'), () => import('./${path.basename(form, '.tsx')}')) };`,
  );

  assert.equal(pageFormOwnsItsRoute.check([routes]).length, 1);
});

test('rejects a stepped form screen mounted over its register', () => {
  const form = fixture('export function Component() { return <FormScreen title="Raise" />; }', 'RaiseForm.tsx');

  const routes = fixture(
    `const route = { lazy: modalOver(() => import('./Register'), () => import('./${path.basename(form, '.tsx')}')) };`,
  );

  assert.equal(pageFormOwnsItsRoute.check([routes]).length, 1);
});

test('allows a popup form over its register', () => {
  const form = fixture('export function Component() { return <FormPage presentation="popup" title="New" />; }', 'PopupForm.tsx');

  const routes = fixture(
    `const route = { lazy: modalOver(() => import('./Register'), () => import('./${path.basename(form, '.tsx')}')) };`,
  );

  assert.equal(pageFormOwnsItsRoute.check([routes]).length, 0);
});

test('allows a page form routed alone', () => {
  const form = fixture('export function Component() { return <FormPage presentation="page" title="New" />; }', 'AloneForm.tsx');

  const routes = fixture(`const route = { lazy: () => import('./${path.basename(form, '.tsx')}') };`);

  assert.equal(pageFormOwnsItsRoute.check([routes]).length, 0);
});

test('rejects a page form rendered beside its register in one fragment', () => {
  fixture('export function Component() { return <FormPage presentation="page" title="New" />; }', 'SideForm.tsx');

  const file = fixture(
    "import { Component as SideForm } from './SideForm'; export function Page() { return <><Register /><SideForm /></>; }",
  );

  assert.equal(pageFormOwnsItsRoute.check([file]).length, 1);
});

test('rejects a page form behind a condition beside the register', () => {
  fixture('export function Component() { return <FormPage presentation="page" title="New" />; }', 'CondForm.tsx');

  const file = fixture(
    "import { Component as CondForm } from './CondForm'; export function Page() { return <div><Register />{creating ? <CondForm /> : null}</div>; }",
  );

  assert.equal(pageFormOwnsItsRoute.check([file]).length, 1);
});

test('allows a page form chosen instead of the register', () => {
  fixture('export function Component() { return <FormPage presentation="page" title="New" />; }', 'EitherForm.tsx');

  const file = fixture(
    "import { Component as EitherForm } from './EitherForm'; export function Page() { return creating ? <EitherForm /> : <Register />; }",
  );

  assert.equal(pageFormOwnsItsRoute.check([file]).length, 0);
});

test('catches a differently named helper that mounts two screens', () => {
  const form = fixture('export function Component() { return <FormPage presentation="page" title="New" />; }', 'HelperForm.tsx');

  const routes = fixture(
    `const route = { lazy: stacked(() => import('./Register'), () => import('./${path.basename(form, '.tsx')}')) };`,
  );

  assert.equal(pageFormOwnsItsRoute.check([routes]).length, 1);
});

const groupsAreTabsNotStacked = tabRules.find((rule) => rule.id === 'groups-are-tabs-not-stacked');

test('rejects a card drawn once per item in a column', () => {
  const file = fixture(
    'export function Page() { return <div className="flex flex-col gap-4">{items.map((i) => <Card key={i}><CardTitle>{i}</CardTitle></Card>)}</div>; }',
  );

  assert.equal(groupsAreTabsNotStacked.check([file]).length, 1);
});

test('rejects a heading with a list under it drawn once per group', () => {
  const file = fixture(
    'export function Page() { return <>{groups.map((g) => <section key={g}><h3>{g}</h3><RecordList rows={[]} /></section>)}</>; }',
  );

  assert.equal(groupsAreTabsNotStacked.check([file]).length, 1);
});

test('allows cards mapped into a multi-column grid', () => {
  const file = fixture(
    'export function Page() { return <div className="grid grid-cols-1 gap-4 md:grid-cols-3">{items.map((i) => <Card key={i}>{i}</Card>)}</div>; }',
  );

  assert.equal(groupsAreTabsNotStacked.check([file]).length, 0);
});

test('allows groups that are tab items', () => {
  const file = fixture(
    'export function Page() { return <DetailTabs label="x" items={items.map((i) => ({ id: i, label: i, panel: <Card><CardTitle>{i}</CardTitle></Card> }))} />; }',
  );

  assert.equal(groupsAreTabsNotStacked.check([file]).length, 0);
});

test('allows a mapped group with a rules-allow reason', () => {
  const file = fixture(
    'export function Page() {\n  return (\n    <div className="flex flex-col gap-4">\n      {/* rules-allow: groups-are-tabs-not-stacked every report is read in order, top to bottom */}\n      {items.map((i) => <Card key={i}>{i}</Card>)}\n    </div>\n  );\n}',
  );

  // The check reports; the harness applies the suppression comment.
  assert.equal(groupsAreTabsNotStacked.check([file]).length, 1);
});

const popupFormIsShort = overlayRules.find((rule) => rule.id === 'popup-form-is-short');

const field = (name) => `{ name: '${name}', label: '${name}' }`;

test('rejects a popup form with more than five fields', () => {
  const fields = ['a', 'b', 'c', 'd', 'e', 'f'].map(field).join(', ');

  const file = fixture(
    `const fields = [${fields}]; export function C() { return <FormPage presentation="popup" title="New" />; }`,
  );

  assert.equal(popupFormIsShort.check([file]).length, 1);
});

test('allows a popup form with five fields', () => {
  const fields = ['a', 'b', 'c', 'd', 'e'].map(field).join(', ');

  const file = fixture(
    `const fields = [${fields}]; export function C() { return <FormPage presentation="popup" title="New" />; }`,
  );

  assert.equal(popupFormIsShort.check([file]).length, 0);
});

test('allows a long form that is a page', () => {
  const fields = ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map(field).join(', ');

  const file = fixture(
    `const fields = [${fields}]; export function C() { return <FormPage presentation="page" title="New" />; }`,
  );

  assert.equal(popupFormIsShort.check([file]).length, 0);
});

test('rejects a hand-written popup with more than five fields', () => {
  const field = '<Field><FieldLabel>x</FieldLabel><Input /></Field>';
  const file = fixture(`export function C() { return <Popup title="x">${field.repeat(6)}</Popup>; }`);

  assert.equal(popupFormIsShort.check([file]).length, 1);
});

test('allows a hand-written popup with five fields', () => {
  const field = '<Field><FieldLabel>x</FieldLabel><Input /></Field>';
  const file = fixture(`export function C() { return <Popup title="x">${field.repeat(5)}</Popup>; }`);

  assert.equal(popupFormIsShort.check([file]).length, 0);
});

test('rejects a count in brackets after a tab label', () => {
  const file = fixture(
    'export function T() { return <TabsList><TabsTrigger value="a">{COPY.review} ({rows.length})</TabsTrigger></TabsList>; }',
  );

  assert.equal(tabCountsUseBadge.check([file]).length, 1);
});

test('rejects a literal bracketed number in a tab', () => {
  const file = fixture('export function T() { return <TabsTrigger value="a">Open (3)</TabsTrigger>; }');

  assert.equal(tabCountsUseBadge.check([file]).length, 1);
});

test('rejects a label and count joined in a template string', () => {
  const file = fixture(
    'export function T() { return <TabsTrigger value="a">{`${label} (${count})`}</TabsTrigger>; }',
  );

  assert.equal(tabCountsUseBadge.check([file]).length, 1);
});

test('rejects a count appended through a conditional string', () => {
  const file = fixture(
    'export function T() { return <TabsTrigger value="a">{item.label}{item.count ? ` (${item.count})` : \'\'}</TabsTrigger>; }',
  );

  assert.equal(tabCountsUseBadge.check([file]).length, 1);
});

test('rejects a count drawn as a hand-styled pill', () => {
  const file = fixture(
    'export function T() { return <TabsTrigger value="a">Alerts<span className="ml-2 rounded-full bg-error px-1">{open}</span></TabsTrigger>; }',
  );

  assert.equal(tabCountsUseBadge.check([file]).length, 1);
});

test('rejects a tab item whose label carries its count', () => {
  const file = fixture(
    'export const items = [{ id: "a", label: `Controls (${n})`, panel: <p /> }];',
  );

  assert.equal(tabCountsUseBadge.check([file]).length, 1);
});

test('allows a label with a Badge child, including zero', () => {
  const file = fixture(
    'export function T() { return <TabsTrigger value="a">{COPY.review}{\' \'}<Badge variant="neutral">{rows.length}</Badge></TabsTrigger>; }',
  );

  assert.equal(tabCountsUseBadge.check([file]).length, 0);
});

test('allows a tab label that is only text, and bracketed words that are not a count', () => {
  const plain = fixture('export function T() { return <TabsTrigger value="a">{COPY.title}</TabsTrigger>; }');
  const words = fixture('export function T() { return <TabsTrigger value="a">Policies (draft)</TabsTrigger>; }');

  assert.equal(tabCountsUseBadge.check([plain]).length, 0);
  assert.equal(tabCountsUseBadge.check([words]).length, 0);
});

test('allows a tab item label without a count', () => {
  const file = fixture('export const items = [{ id: "a", label: "Controls", panel: <p /> }];');

  assert.equal(tabCountsUseBadge.check([file]).length, 0);
});

test('rejects a status split drawn as a counted row list', () => {
  const file = fixture(
    'export function P() { return <Card><dl>{statusRows.map((row) => <div key={row.key}><dt><Badge variant="neutral">{row.key}</Badge></dt><dd>{row.count}</dd></div>)}</dl></Card>; }',
  );

  assert.equal(statusDistributionIsChart.check([file]).length, 1);
});

test('rejects a counted list of stages in a list element', () => {
  const file = fixture(
    'export function P() { return <ul>{stageCounts.map((entry) => <li key={entry.stage}>{entry.stage}<strong>{entry.total}</strong></li>)}</ul>; }',
  );

  assert.equal(statusDistributionIsChart.check([file]).length, 1);
});

test('allows the same counts drawn by a chart', () => {
  const file = fixture(
    'export function P() { return <Card><BarChart data={statusRows.map((row) => ({ label: row.key, value: row.count }))} label="x" layout="horizontal" /></Card>; }',
  );

  assert.equal(statusDistributionIsChart.check([file]).length, 0);
});

test('allows a counted legend beside a chart in the same card', () => {
  const file = fixture(
    'export function P() { return <Card><DonutChart data={[]} label="x" /><ul>{statusRows.map((row) => <li key={row.key}>{row.key}{row.count}</li>)}</ul></Card>; }',
  );

  assert.equal(statusDistributionIsChart.check([file]).length, 0);
});

test('allows a mapped list that is not a status split', () => {
  const file = fixture(
    'export function P() { return <ul>{members.map((member) => <li key={member.id}>{member.name}<strong>{member.count}</strong></li>)}</ul>; }',
  );

  assert.equal(statusDistributionIsChart.check([file]).length, 0);
});
