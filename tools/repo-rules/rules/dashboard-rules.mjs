// A dashboard is composed the way the component library's dashboard 4 is: header, metrics, quick actions, one chart, one worklist.
import { isEl } from '../lib/components.mjs';
import { ast, attrText, getAttr, jsxName, lineOf, read, rel, ts, visit } from '../lib/core.mjs';

const DOC = 'nova-shared-frontend/standards/DASHBOARDS.md, after the component library demo Dashboard4Page';

/** Dashboard pages, and the components a dashboard folder keeps for them. */
export function isDashboardFile(file) {
  if (/\.(test|spec|stories)\.tsx?$/.test(file) || !file.endsWith('.tsx')) return false;

  const name = file.split('/').at(-1) ?? '';

  return /Dashboard/.test(name) || /^Home[A-Z.]/.test(name) || /\/dashboard\/components\//.test(file);
}

/** Dashboard pages only: the files that compose the whole screen. */
function isDashboardPage(file) {
  const name = file.split('/').at(-1) ?? '';

  return isDashboardFile(file) && !/\/components\//.test(file) && (/Dashboard/.test(name) || /^Home[A-Z.]/.test(name));
}

function hasAncestor(node, names) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (isEl(parent) && names.has(jsxName(parent))) return true;
  }

  return false;
}

function elementsNamed(src, names) {
  const found = [];

  visit(src, (node) => {
    if (isEl(node) && names.has(jsxName(node))) found.push(node);
  });

  return found;
}

const SECTIONED = new Set(['SectionHeader', 'MetricCards', 'Card', 'QuickActions', 'Table']);

export const dashboardSectionsInPageSection = {
  id: 'dashboard-sections-in-page-section',
  doc: `${DOC}: every block of a dashboard page (header, metrics, cards, quick actions, tables) sits in a PageSection.`,
  why: 'PageSection sets the vertical rhythm between blocks. A block outside one sits at a different gap from its neighbours, which is the first thing that makes a dashboard look assembled by hand.',
  check(files) {
    const out = [];

    for (const f of files.filter(isDashboardPage)) {
      const src = ast(f);

      for (const node of elementsNamed(src, SECTIONED)) {
        if (hasAncestor(node, new Set(['PageSection'])) || hasAncestor(node, SECTIONED)) continue;

        out.push({ file: rel(f), line: lineOf(src, node.getStart()), message: `<${jsxName(node)}> is not inside a <PageSection>` });
      }
    }

    return out;
  },
};

export const dashboardHeader = {
  id: 'dashboard-header',
  doc: `${DOC}: a dashboard page opens with SectionHeader holding a SectionTitle and a SectionDescription; actions go in SectionActions.`,
  why: 'One header shape on every dashboard: the reader always finds the title, the sentence under it and the page actions in the same place.',
  check(files) {
    const out = [];

    for (const f of files.filter(isDashboardPage)) {
      const src = ast(f);
      const headers = elementsNamed(src, new Set(['SectionHeader']));

      for (const legacy of elementsNamed(src, new Set(['PageTitle', 'PageHeader', 'h1']))) {
        out.push({ file: rel(f), line: lineOf(src, legacy.getStart()), message: `<${jsxName(legacy)}> heads the dashboard: use SectionHeader with SectionTitle and SectionDescription` });
      }

      if (headers.length === 0) {
        out.push({ file: rel(f), line: 1, message: 'dashboard page has no SectionHeader' });

        continue;
      }

      const [header] = headers;
      const inside = elementsNamed(header, new Set(['SectionTitle', 'SectionDescription']));
      const has = (name) => inside.some((node) => jsxName(node) === name);

      if (!has('SectionTitle') || !has('SectionDescription')) {
        out.push({ file: rel(f), line: lineOf(src, header.getStart()), message: 'the dashboard SectionHeader needs both a SectionTitle and a SectionDescription' });
      }
    }

    return out;
  },
};

const QUICK = /quick[\s_-]*(actions?|links?)|shortcuts?/i;

export const dashboardQuickActionsFromLibrary = {
  id: 'dashboard-quick-actions-from-library',
  doc: `${DOC}: quick actions on a dashboard are the library QuickActions (or QuickActionCard), never hand-built link cards.`,
  why: 'The library owns the tile, its focus ring, its customise dialog and its layout. A hand-built grid of icon cards with arrows looks close and is not, and it never gets the library fixes.',
  check(files) {
    const out = [];

    for (const f of files.filter(isDashboardFile)) {
      const text = read(f);

      if (!QUICK.test(text) || /\bQuickAction(s|Card)\b/.test(text)) continue;

      const src = ast(f);
      const index = text.search(QUICK);

      out.push({ file: rel(f), line: lineOf(src, index), message: 'quick actions without the library QuickActions or QuickActionCard' });
    }

    return out;
  },
};

export const dashboardSoftTable = {
  id: 'dashboard-soft-table',
  doc: `${DOC}: a dashboard table is <Table variant="soft"> with <TableContent variant="soft"> and a TablePagination in <TableFooter noBorder>.`,
  why: 'The soft table is the dashboard look; a worklist without a pager either fetches everything or silently stops at one page.',
  check(files) {
    const out = [];

    for (const f of files.filter(isDashboardFile)) {
      const src = ast(f);

      for (const table of elementsNamed(src, new Set(['Table']))) {
        const line = lineOf(src, table.getStart());

        if (attrText(getAttr(table, 'variant')) !== 'soft') out.push({ file: rel(f), line, message: '<Table> on a dashboard takes variant="soft"' });

        const content = elementsNamed(table, new Set(['TableContent']));

        for (const node of content) {
          if (attrText(getAttr(node, 'variant')) !== 'soft') out.push({ file: rel(f), line: lineOf(src, node.getStart()), message: '<TableContent> on a dashboard takes variant="soft"' });
        }

        if (elementsNamed(table, new Set(['TablePagination'])).length === 0) out.push({ file: rel(f), line, message: 'the dashboard table has no TablePagination' });
      }
    }

    return out;
  },
};

export const dashboardChartsFromKit = {
  id: 'dashboard-charts-from-kit',
  doc: `${DOC}: dashboard charts come from @nova/kit/charts, never straight from @nivo.`,
  why: 'The kit charts carry the shared theme, token colours, rounding and the loading, empty and error states. A page that imports nivo itself rebuilds all of that and drifts.',
  check(files) {
    const out = [];

    for (const f of files.filter(isDashboardFile)) {
      const src = ast(f);

      for (const statement of src.statements) {
        if (!ts.isImportDeclaration(statement)) continue;

        const from = statement.moduleSpecifier.getText().slice(1, -1);

        if (from.startsWith('@nivo/')) out.push({ file: rel(f), line: lineOf(src, statement.getStart()), message: `imports ${from}: use BarChart, LineChart or DonutChart from @nova/kit/charts` });
      }
    }

    return out;
  },
};

export default [dashboardSectionsInPageSection, dashboardHeader, dashboardQuickActionsFromLibrary, dashboardSoftTable, dashboardChartsFromKit];
