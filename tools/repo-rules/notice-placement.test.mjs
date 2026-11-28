import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { noInformationalNotice, noNoticeInPopup, noticesAtPageTop, noticesOutsideSurfaces, oneNoticePerPage } from './ui-rules.mjs';

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-notice-rules-'));

let fixtureIndex = 0;

after(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

function fixture(source) {
  const file = path.join(fixtureRoot, `case-${fixtureIndex++}.tsx`);
  fs.writeFileSync(file, source);

  return file;
}

for (const surface of ['Card', 'Table', 'TableContent', 'DetailPanel', 'FormScreenCard', 'WizardSection']) {
  test(`rejects notices inside ${surface}`, () => {
    const file = fixture(`export function Page() { return <${surface}><Banner heading="Warning" /></${surface}>; }`);

    assert.equal(noticesOutsideSurfaces.check([file]).length, 1);
  });
}

test('follows a component declared in the same file', () => {
  const file = fixture('function CriteriaTab() { return <Banner heading="Missing criteria" />; } export function Page() { return <Card><CriteriaTab /></Card>; }');

  assert.equal(noticesOutsideSurfaces.check([file]).length, 1);
});

test('follows a component imported from another file', () => {
  const child = fixture('export function CriteriaTab() { return <div><Notice /></div>; }');
  const file = fixture(`import { CriteriaTab } from './${path.basename(child, '.tsx')}'; export function Page() { return <Card><CriteriaTab /></Card>; }`);

  assert.equal(noticesOutsideSurfaces.check([file]).length, 1);
});

test('allows one notice at the page top, before the tabs', () => {
  const file = fixture('export function Page() { return <><PageHeader />{problem ? <Banner /> : null}<Tabs /><Card /></>; }');

  assert.equal(noticesOutsideSurfaces.check([file]).length, 0);
  assert.equal(noticesAtPageTop.check([file]).length, 0);
  assert.equal(oneNoticePerPage.check([file]).length, 0);
});

test('rejects a notice at the bottom of the page', () => {
  const file = fixture('export function Page() { return <><Card />{problem ? <Notice /> : null}</>; }');

  assert.equal(noticesAtPageTop.check([file]).length, 1);
});

test('rejects a notice between content surfaces', () => {
  const file = fixture('export function Page() { return <><Card />{problem ? <Banner /> : null}<Card /></>; }');

  assert.equal(noticesAtPageTop.check([file]).length, 1);
});

test('rejects a notice under the tab strip', () => {
  const file = fixture('export function Page() { return <><Tabs />{problem ? <BannerWithAction /> : null}<Card /></>; }');

  assert.equal(noticesAtPageTop.check([file]).length, 1);
});

test('rejects two notices that can show together', () => {
  const file = fixture('export function Page() { return <>{a ? <Banner /> : null}{b ? <Banner /> : null}<Card /></>; }');

  assert.equal(oneNoticePerPage.check([file]).length, 1);
});

test('allows alternatives in one ternary as one notice', () => {
  const file = fixture('export function Page() { return <>{a ? <Banner /> : b ? <Notice /> : null}<Card /></>; }');

  assert.equal(oneNoticePerPage.check([file]).length, 0);
});

test('allows the wizard notice slot that renders above its card', () => {
  const file = fixture('export function Page() { return <WizardSection notice={<Banner />}><Field /></WizardSection>; }');

  assert.equal(noticesOutsideSurfaces.check([file]).length, 0);
});

test('does not treat portal content as part of its launching card', () => {
  const file = fixture('export function Page() { return <Card><Popup><Banner /></Popup></Card>; }');

  assert.equal(noticesOutsideSurfaces.check([file]).length, 0);
});

test('rejects an always-on info banner as a description', () => {
  const file = fixture('export function Page() { return <><Banner variant="info" heading="Pre-audit is advisory." /><Card /></>; }');

  assert.equal(noInformationalNotice.check([file]).length, 1);
});

test('rejects a banner with no variant, which defaults to info', () => {
  const file = fixture('export function Page() { return <><Banner heading="Always here." /><Card /></>; }');

  assert.equal(noInformationalNotice.check([file]).length, 1);
});

test('allows a conditional state notice and non-info variants', () => {
  const conditional = fixture('export function Page() { return <>{blocked ? <Banner variant="info" heading="x" /> : null}<Card /></>; }');
  const warning = fixture('export function Page() { return <><Banner variant="warning" heading="x" /><Card /></>; }');

  assert.equal(noInformationalNotice.check([conditional]).length, 0);
  assert.equal(noInformationalNotice.check([warning]).length, 0);
});

test('rejects a notice inside a popup', () => {
  const file = fixture('export function Page() { return <Popup title="x"><Banner variant="warning" heading="x" /><Field /></Popup>; }');

  assert.equal(noNoticeInPopup.check([file]).length, 1);
});

test('rejects the banner prop of a popup form', () => {
  const file = fixture('export function Page() { return <FormPage presentation="popup" banner={e ? <Banner variant="danger" heading="x" /> : undefined} />; }');

  assert.equal(noNoticeInPopup.check([file]).length, 1);
});

test('allows the banner prop of a page form', () => {
  const file = fixture('export function Page() { return <FormPage presentation="page" banner={e ? <Banner variant="danger" heading="x" /> : undefined} />; }');

  assert.equal(noNoticeInPopup.check([file]).length, 0);
});
