import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { CEILING, noOversizedPageFetch } from './rules/pagination-rules.mjs';

const fixtureRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-pagination-rules-'));

let fixtureIndex = 0;

after(() => fs.rmSync(fixtureRoot, { recursive: true, force: true }));

function fixture(source, ext = '.ts') {
  const file = path.join(fixtureRoot, `case-${fixtureIndex++}${ext}`);

  fs.writeFileSync(file, source);

  return file;
}

const findings = (...sources) => noOversizedPageFetch.check(sources);

test('flags a literal page size over the ceiling', () => {
  assert.equal(findings(fixture('export const q = { query: { page_size: 200 } };')).length, 1);
});

test('allows a screenful', () => {
  assert.equal(findings(fixture('export const q = { query: { page_size: 20 } };')).length, 0);
  assert.equal(findings(fixture('export const q = { query: { page_size: 50 } };')).length, 0);
});

test('allows a small deliberate size', () => {
  assert.equal(findings(fixture('export const q = { query: { page_size: 4 } };')).length, 0);
  assert.equal(findings(fixture('export const q = { query: { page_size: 1 } };')).length, 0);
});

test('flags limit, which is the same fetch by another name', () => {
  assert.equal(findings(fixture('export const q = { query: { limit: 200 } };')).length, 1);
});

test('allows a small limit', () => {
  assert.equal(findings(fixture('export const q = { query: { limit: 12 } };')).length, 0);
});

test('flags a variable pointing at 200 in the same file', () => {
  assert.equal(
    findings(fixture('const MAX_PAGE_SIZE = 200; export const q = { query: { page_size: MAX_PAGE_SIZE } };')).length,
    1,
  );
});

test('flags a variable pointing at 200 declared in another file', () => {
  const shared = fixture('export const MAX_PAGE_SIZE = 200;');
  const page = fixture(`import { MAX_PAGE_SIZE } from './${path.basename(shared, '.ts')}'; export const q = { query: { page_size: MAX_PAGE_SIZE } };`);

  assert.equal(noOversizedPageFetch.check([shared, page]).length, 1);
});

test('flags a member of a size table', () => {
  assert.equal(
    findings(fixture('const MAX_PAGE_SIZE = 200; const PAGE_SIZE = { filterOptions: MAX_PAGE_SIZE }; export const q = { query: { page_size: PAGE_SIZE.filterOptions } };')).length,
    1,
  );
});

test('leaves a declared cap alone when nobody fetches with it, because a cap is legitimate', () => {
  assert.equal(findings(fixture('export const MAX_PAGE_SIZE = 200;')).length, 0);
  assert.equal(findings(fixture('const MAX_FILE_SIZE = 2000000; const PAGE_SIZE = 20;')).length, 0);
});

test('names the browser filter when the file sifts its own rows', () => {
  const [finding] = findings(fixture('const q = { query: { page_size: 200 } };\nexport const rows = q.data.filter((r) => r.live);'));

  assert.match(finding.message, /filters the result in the browser/);
});

test('does not mention a browser filter when there is none', () => {
  const [finding] = findings(fixture('export const q = { query: { page_size: 200 } };'));

  assert.match(finding.message, /page it with the kit pager/);
});

test('leaves a computed size alone rather than guessing', () => {
  assert.equal(findings(fixture('export const q = { query: { page_size: rowsPerScreen() } };')).length, 0);
  assert.equal(findings(fixture('export const q = { query: { page_size: rows.length } };')).length, 0);
});

test('ignores a test file', () => {
  assert.equal(findings(fixture('export const q = { query: { page_size: 200 } };', '.test.ts')).length, 0);
});

test('reports the ceiling it enforced', () => {
  assert.equal(CEILING, 50);
});

// ---- no-browser-filtering ----------------------------------------------------------------------

import { BACKEND_EXCUSE, suppression } from './lib/core.mjs';
import { noBrowserFiltering } from './rules/pagination-rules.mjs';

const sifted = (source) => noBrowserFiltering.check([fixture(source, '.tsx')]);

test('flags a filter on what a data hook returned', () => {
  assert.equal(sifted('const q = useQueryEndpoint(e); export const live = (q.data ?? []).filter((r) => r.live);').length, 1);
});

test('flags a filter on a name derived from the hook', () => {
  assert.equal(sifted('const q = usePagedEndpoint(e); const all = q.data ?? []; export const mine = all.filter((r) => r.mine);').length, 1);
});

test('flags a destructured data field', () => {
  assert.equal(sifted('const { data } = useQuery(o); export const n = data.filter((r) => r.open).length;').length, 1);
});

test('flags a client-side sort, which belongs in ordering', () => {
  const [f] = sifted('const q = useQueryEndpoint(e); export const s = [...(q.data ?? [])].sort((a, b) => a.n - b.n);');

  assert.match(f.message, /ordering/);
});

test('flags a slice pager over fetched rows', () => {
  const [f] = sifted('const hits = useSearchQuery(q); export const shown = hits.slice(0, 20);');

  assert.match(f.message, /page_size|pager/);
});

test('flags a filter inside useMemo', () => {
  assert.equal(sifted('const q = usePanelList(e); export const rows = useMemo(() => q.data?.items.filter((r) => r.parent === id), [q.data]);').length, 1);
});

test('reports a chained filter and sort once each', () => {
  assert.equal(sifted('const q = useQueryEndpoint(e); export const r = (q.data ?? []).filter((x) => x.a).sort((a, b) => a.n - b.n);').length, 2);
});

test('leaves a list the code itself declared alone', () => {
  assert.equal(sifted('const SOURCES = ["a", "b"]; const q = useQueryEndpoint(e); export const shown = SOURCES.filter((s) => s !== "a");').length, 0);
});

test('leaves map, find and some alone, they discard nothing', () => {
  assert.equal(sifted('const q = useQueryEndpoint(e); export const a = (q.data ?? []).map((r) => r.id); export const b = q.data?.find((r) => r.id === 1);').length, 0);
});

test('does not treat useQueryClient as rows', () => {
  assert.equal(sifted('const qc = useQueryClient(); export const k = qc.getQueryCache().getAll().filter((x) => x.isStale());').length, 0);
});

test('does not match a property that happens to share a tracked name', () => {
  assert.equal(sifted('const { data } = useQuery(o); export const f = other.data.filter((r) => r.x);').length, 0);
});

test('a rules-allow with a real reason is honoured', () => {
  const file = fixture('const q = useQueryEndpoint(e);\n// rules-allow: no-browser-filtering hides the row the reader just deleted, optimistically, until the refetch lands\nexport const r = (q.data ?? []).filter((x) => x.id !== gone);', '.tsx');

  assert.equal(suppression(file, 3, 'no-browser-filtering', BACKEND_EXCUSE), 'allowed');
});

test('a rules-allow that blames the backend is refused', () => {
  for (const reason of [
    'the backend has no filter for this yet',
    'endpoint is not paginated so we page here',
    'known debt awaiting a server-side filter',
    'no API parameter for parent record',
  ]) {
    const file = fixture(`const q = useQueryEndpoint(e);\n// rules-allow: no-browser-filtering ${reason}\nexport const r = (q.data ?? []).filter((x) => x.p === id);`, '.tsx');

    assert.equal(suppression(file, 3, 'no-browser-filtering', BACKEND_EXCUSE), 'refused', reason);
  }
});

test('a page fetch rules-allow that blames the backend is refused too', () => {
  const file = fixture('// rules-allow: no-oversized-page-fetch no endpoint filters by parent record yet\nexport const q = { query: { page_size: 200 } };');

  assert.equal(suppression(file, 2, 'no-oversized-page-fetch', noOversizedPageFetch.refuseAllow), 'refused');
});

test('a page size the reader picks from a dropdown is never reported', () => {
  assert.equal(findings(fixture('const [size, setSize] = useState(25); export const q = { query: { page_size: size } };')).length, 0);
});

test('a hook that merely contains Page is not a data hook', () => {
  assert.equal(sifted('const patterns = usePagePatterns(); const held = (p) => patterns.can(p); export const v = actions.filter((a) => held(a.p)).slice(0, 1);').length, 0);
});
