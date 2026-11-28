import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { listItemsHaveGap, dashboardListsScroll } from './ui-rules.mjs';
import loaderRules from './rules/loader-rules.mjs';
import { listGapSmell } from './rules/jsx-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'list-item-rules-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function check(source, rule = listItemsHaveGap) {
  const file = path.join(root, `case-${index++}.tsx`);
  fs.writeFileSync(file, source);

  return rule.check([file]);
}

for (const source of [
  '<Card>{rows.map(row => <ListItem title={row.name} />)}</Card>',
  '<div><ListItem title="A" /><ListItem title="B" /></div>',
  '<><ListItem title="A" /><ListItem title="B" /></>',
  '<div className="flex flex-col gap-0">{rows.map(row => <ListItem />)}</div>',
  '<div className="gap-3">{rows.map(row => <ListItem />)}</div>',
  '<div className="flex flex-col gap-x-3">{rows.map(row => <ListItem />)}</div>',
  '<div className="flex flex-col gap-[0px]">{rows.map(row => <ListItem />)}</div>',
  '<Card><QueryState>{rows?.map(row => <ListItem />)}</QueryState></Card>',
  '<ul className="divide-y">{rows.map(row => <li><ListItem /></li>)}</ul>',
]) test(`rejects missing or ineffective gaps: ${source}`, () => assert.equal(check(source).length, 1));

for (const source of [
  '<div className="flex flex-col gap-3">{rows.map(row => <ListItem />)}</div>',
  '<div className="grid gap-y-2">{rows.map(row => <ListItem />)}</div>',
  '<div className="space-y-3"><ListItem /><ListItem /></div>',
  '<div><ListItem /></div>',
  '<ul>{rows.map(row => <li><ListItem className="rounded-none" /></li>)}</ul>',
  '<div>{rows.map(row => <Card><ListItem /></Card>)}</div>',
]) test(`accepts intentional layout: ${source}`, () => assert.equal(check(source).length, 0));

test('recognizes a library import alias', () => assert.equal(check('import { ListItem as Row } from "@nova-create-hub/components"; const Page = () => <div>{rows.map(row => <Row />)}</div>;').length, 1));

for (const classes of ['', 'max-h-80 overflow-y-auto', 'overflow-y-auto scroll-mask', 'max-h-80 scroll-mask']) {
  test(`rejects incomplete dashboard scrolling: ${classes}`, () => assert.equal(check(`<DashboardPage rows={[<Card><div className="${classes}"><div className="flex flex-col gap-3">{rows.map(row => <ListItem />)}</div></div></Card>]} />`, dashboardListsScroll).length, 1));
}

test('accepts a bounded masked dashboard list', () => assert.equal(check('<DashboardPage rows={[<Card><div className="max-h-80 overflow-y-auto scroll-mask"><div className="flex flex-col gap-3">{rows.map(row => <ListItem />)}</div></div></Card>]} />', dashboardListsScroll).length, 0));

test('does not require dashboard scrolling for an ordinary form list', () => assert.equal(check('<Card><div className="flex flex-col gap-3">{rows.map(row => <ListItem />)}</div></Card>', dashboardListsScroll).length, 0));

test('legacy divider check accepts separated ListItem tiles', () => assert.equal(check('<ul className="flex flex-col gap-3">{rows.map(row => <li><ListItem /></li>)}</ul>', listGapSmell).length, 0));

test('legacy divider check still catches ordinary flat rows', () => assert.equal(check('<ul className="flex flex-col gap-3">{rows.map(row => <li>{row.title}</li>)}</ul>', listGapSmell).length, 1));


for (const library of ['@nova-create-hub/components']) {
  test(`recognizes aliased ListItem from ${library}`, () => assert.equal(check(`import { ListItem as Row } from "${library}"; const Page = () => <div>{rows.map(row => <Row />)}</div>;`).length, 1));
  test(`rejects Node runtime imports from ${library}`, () => {
    const directory = path.join(root, 'e2e');
    fs.mkdirSync(directory, { recursive: true });
    const file = path.join(directory, `case-${index++}.ts`);
    fs.writeFileSync(file, `import { Button } from "${library}"; export const action = Button;`);
    assert.equal(loaderRules[0].check([file]).length, 1);
  });
}


for (const library of ['@nova-create-hub/components']) {
  test(`checks split Radix state for a consumer depending on ${library}`, () => {
    const directory = path.join(root, `dependency-${index++}`);
    fs.mkdirSync(directory, { recursive: true });
    fs.writeFileSync(path.join(directory, 'package.json'), JSON.stringify({ dependencies: { [library]: '^2.6.1' } }));
    fs.writeFileSync(path.join(directory, 'pnpm-lock.yaml'), "packages:\n  '@radix-ui/react-focus-scope@1.0.0': {}\n  '@radix-ui/react-focus-scope@2.0.0': {}\n");
    const module = new URL('./rules/dependency-rules.mjs', import.meta.url).href;
    const output = execFileSync(process.execPath, ['--input-type=module', '--eval', `import { radixSingleInstance } from ${JSON.stringify(module)}; process.stdout.write(JSON.stringify(radixSingleInstance.check()));`], { cwd: directory, encoding: 'utf8' });

    assert.equal(JSON.parse(output).length, 1);
  });
}
