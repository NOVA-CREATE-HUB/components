// A split of records by status is a chart. A counted row list is a table nobody asked for.
import { isEl } from '../lib/components.mjs';
import { ast, jsxName, lineOf, read, rel, ts, visit } from '../lib/core.mjs';

const isFixture = (file) => /\.(test|stories|spec)\.tsx?$/.test(file);

/** Elements that draw the split. A row list that sits beside one of these is its legend. */
const CHART_ELEMENTS = new Set([
  'BarChart',
  'DonutChart',
  'LineChart',
  'SeverityMatrix',
  'ResponsiveBar',
  'ResponsiveLine',
  'ChartFrame',
  'ProgressBar',
  'svg',
]);

/** The surfaces a dashboard puts a distribution in. */
const SURFACES = new Set(['Card', 'SectionCard', 'DetailPanel', 'DetailSection', 'ChartCard']);

/** What a mapped collection of status buckets is called. */
const DISTRIBUTION_SOURCE = /status|stage|state|bucket|distribution|breakdown/i;

/** A count rendered as the text of a row: `{row.count}`, `{count}`, `{entry.total}`. */
const COUNT_EXPRESSION = /^\{\s*(?:[\w$]+\.)?(?:count|total)\s*\}$/;

function containsChart(node) {
  let found = false;

  visit(node, (inner) => {
    if (isEl(inner) && CHART_ELEMENTS.has(jsxName(inner))) found = true;
  });

  return found;
}

/** Does the callback render a count as the text of a row? */
function rendersCount(callback) {
  let found = false;

  visit(callback, (inner) => {
    if (ts.isJsxExpression(inner) && ts.isJsxElement(inner.parent) && COUNT_EXPRESSION.test(inner.getText())) found = true;
  });

  return found;
}

/** The card the list sits in, else the component that renders it. */
function enclosingSurface(call, callback) {
  for (let up = call.parent; up; up = up.parent) {
    if (up === callback) continue;

    if (isEl(up) && SURFACES.has(jsxName(up))) return up;
  }

  for (let up = call.parent; up; up = up.parent) {
    if (ts.isFunctionDeclaration(up) || ts.isArrowFunction(up) || ts.isFunctionExpression(up)) {
      if (up !== callback) return up;
    }
  }

  return call.getSourceFile();
}

export const statusDistributionIsChart = {
  id: 'status-distribution-is-chart',
  doc: 'A dashboard shows how records split by status as a chart from @nova/kit/charts. A mapped list of status labels with a count on each row, in a surface with no chart, is a distribution drawn as a table.',
  why: 'A split is read by comparing sizes, and a column of integers hides which status is large. The kit chart draws the same counts as bars the reader compares at a glance, in the shared theme, with honest loading, empty and failed states. A counted legend is fine beside a chart; a counted list alone is the pattern this rule stops.',
  check(files) {
    const out = [];

    for (const f of files) {
      if (!f.endsWith('.tsx') || isFixture(f)) continue;
      const text = read(f);

      if (!text.includes('.map(')) continue;
      const src = ast(f);
      const lines = text.split('\n');

      visit(src, (node) => {
        if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;

        if (node.expression.name.text !== 'map') return;

        if (!DISTRIBUTION_SOURCE.test(node.expression.expression.getText())) return;
        const callback = node.arguments[0];

        if (!callback || !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))) return;

        if (!rendersCount(callback)) return;

        if (containsChart(enclosingSurface(node, callback))) return;
        const line = lineOf(src, node.getStart(src));

        out.push({
          file: rel(f),
          line,
          message:
            'a status split is drawn as a counted row list: render the counts with BarChart or DonutChart from @nova/kit/charts, or silence with a rules-allow line that says why a list reads better here',
          snippet: lines[line - 1]?.trim(),
        });
      });
    }

    return out;
  },
};

export default [statusDistributionIsChart];
