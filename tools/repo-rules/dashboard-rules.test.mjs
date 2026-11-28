import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import {
  dashboardChartsFromKit,
  dashboardHeader,
  dashboardQuickActionsFromLibrary,
  dashboardSectionsInPageSection,
  dashboardSoftTable,
  isDashboardFile,
} from './rules/dashboard-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-dashboard-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(relative, source) {
  const file = path.join(root, `case-${index++}`, relative);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, source);

  return file;
}

const run = (rule, relative, source) => rule.check([fixture(relative, source)]);

const HEADER = `<PageSection><SectionHeader><SectionTitle>Dashboard</SectionTitle><SectionDescription>Today.</SectionDescription></SectionHeader></PageSection>`;

test('scopes to dashboard pages and their dashboard components, never tests', () => {
  assert.equal(isDashboardFile('src/features/dashboard/pages/Dashboard.tsx'), true);
  assert.equal(isDashboardFile('src/pages/HomePage.tsx'), true);
  assert.equal(isDashboardFile('src/features/dashboard/components/RecordsCard.tsx'), true);
  assert.equal(isDashboardFile('src/features/dashboard/pages/Dashboard.test.tsx'), false);
  assert.equal(isDashboardFile('src/modules/risk/RiskRegister.tsx'), false);
});

test('every dashboard block sits in a PageSection', () => {
  const bad = `export function Component() { return (<>${HEADER}<MetricCards><MetricCard /></MetricCards><Card /></>); }`;
  const good = `export function Component() { return (<>${HEADER}<PageSection><MetricCards><MetricCard /></MetricCards></PageSection><PageSection><Card /></PageSection></>); }`;

  assert.deepEqual(run(dashboardSectionsInPageSection, 'pages/Dashboard.tsx', bad).map((f) => f.message), ['<MetricCards> is not inside a <PageSection>', '<Card> is not inside a <PageSection>']);
  assert.equal(run(dashboardSectionsInPageSection, 'pages/Dashboard.tsx', good).length, 0);
});

test('the header carries a title and a description, and no older heading', () => {
  assert.equal(run(dashboardHeader, 'pages/Dashboard.tsx', `export const A = () => ${HEADER};`).length, 0);
  assert.equal(run(dashboardHeader, 'pages/Dashboard.tsx', 'export const A = () => <PageSection><SectionHeader><SectionTitle>D</SectionTitle></SectionHeader></PageSection>;').length, 1);
  assert.equal(run(dashboardHeader, 'pages/Dashboard.tsx', 'export const A = () => <PageTitle title="D" />;').length, 2);
});

test('quick actions come from the library', () => {
  assert.equal(run(dashboardQuickActionsFromLibrary, 'pages/Dashboard.tsx', 'const quickLinks = [];\nexport const A = () => <div>{quickLinks.map(() => null)}</div>;').length, 1);
  assert.equal(run(dashboardQuickActionsFromLibrary, 'pages/Dashboard.tsx', "import { QuickActions } from '@nova-create-hub/components';\nexport const A = () => <QuickActions title=\"Quick actions\" actions={[]} />;").length, 0);
});

test('a dashboard table is soft and pages', () => {
  const bare = 'export const A = () => <Table><TableContent data={[]} /></Table>;';
  const soft = 'export const A = () => <Table variant="soft"><TableContent variant="soft" data={[]} /><TableFooter noBorder><TablePagination totalPages={1} /></TableFooter></Table>;';

  assert.equal(run(dashboardSoftTable, 'dashboard/components/RecordsCard.tsx', bare).length, 3);
  assert.equal(run(dashboardSoftTable, 'dashboard/components/RecordsCard.tsx', soft).length, 0);
});

test('charts come from the kit, not nivo', () => {
  assert.equal(run(dashboardChartsFromKit, 'pages/Dashboard.tsx', "import { ResponsiveBar } from '@nivo/bar';\nexport const A = () => null;").length, 1);
  assert.equal(run(dashboardChartsFromKit, 'pages/Dashboard.tsx', "import { BarChart } from '@nova/kit/charts';\nexport const A = () => null;").length, 0);
});
