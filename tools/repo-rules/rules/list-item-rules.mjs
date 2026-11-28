import { ast, attrText, getAttr, jsxName, lineOf, rel, ts, visit } from '../lib/core.mjs';

const element = (node) => ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node);

const classes = (node) => attrText(getAttr(node, 'className')) ?? '';

const isMap = (node) => ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && node.expression.name.text === 'map';

function ancestors(node) {
  const result = [];

  for (let parent = node.parent; parent; parent = parent.parent) result.push(parent);

  return result;
}

function rowNames(source) {
  const names = new Set(['ListItem']);

  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;

    if (!/^@nova-create-hub\/components(?:\/|$)/.test(statement.moduleSpecifier.text)) continue;
    const bindings = statement.importClause?.namedBindings;

    if (!bindings || !ts.isNamedImports(bindings)) continue;

    for (const item of bindings.elements) {
      if ((item.propertyName ?? item.name).text === 'ListItem') names.add(item.name.text);
    }
  }

  return names;
}

function groups(source) {
  const names = rowNames(source);
  const found = new Map();

  visit(source, (node) => {
    if (!element(node) || !names.has(jsxName(node))) return;

    // Flat rows deliberately share a continuous surface, unlike rounded tiles.
    if (classes(node).split(/\s+/).includes('rounded-none')) return;
    const parents = ancestors(node);
    const map = parents.find(isMap);
    const beforeMap = map ? parents.slice(0, parents.indexOf(map)) : [];

    if (beforeMap.some((parent) => element(parent) && ['Card', 'ListItem'].includes(jsxName(parent)))) return;
    const after = map ? ancestors(map) : parents;
    const host = after.find((parent) => ts.isJsxElement(parent)) ?? after.find((parent) => ts.isJsxFragment(parent));

    if (!host) return;
    const group = found.get(host) ?? { host, rows: [], repeated: false };
    group.rows.push(node);
    group.repeated ||= Boolean(map);
    found.set(host, group);
  });

  return [...found.values()].filter((group) => group.repeated || group.rows.length > 1);
}

function positiveSpacing(token) {
  return /^(?:gap(?:-y)?|space-y)-(?!x-|0(?:$|\.0$)|\[(?:0|0px|0rem)\]$)\S+$/.test(token);
}

function hasGap(node) {
  const tokens = classes(node).split(/\s+/);

  return tokens.some((token) => token.startsWith('space-y-') && positiveSpacing(token)) ||
    (tokens.includes('grid') || (tokens.includes('flex') && tokens.includes('flex-col'))) && tokens.some(positiveSpacing);
}

function scrollSurface(node) {
  const tokens = classes(node).split(/\s+/);

  return tokens.some((token) => /^(?:max-)?h-(?!0$|auto$|none$|full$)\S+$/.test(token)) &&
    tokens.some((token) => /^overflow(?:-y)?-(?:auto|scroll)$/.test(token)) && tokens.includes('scroll-mask');
}

function checkGroups(files, check) {
  const findings = [];

  for (const file of files.filter((name) => name.endsWith('.tsx') && !/\.(test|spec|stories)\.tsx$/.test(name))) {
    const source = ast(file);

    for (const group of groups(source)) {
      const message = check(group);

      if (message) findings.push({ file: rel(file), line: lineOf(source, group.rows[0].getStart()), message });
    }
  }

  return findings;
}

export const listItemsHaveGap = {
  id: 'list-items-have-gap',
  doc: 'Repeated rounded ListItem tiles have a positive vertical gap on their immediate layout container.',
  why: 'Touching rounded tiles merge into a single block and obscure the boundary between records.',
  check: (files) => checkGroups(files, ({ host }) => hasGap(host) ? null : 'ListItem tiles touch: wrap the rows in a flex flex-col gap-3 container (or a grid/space-y layout with positive vertical spacing).'),
};

export const dashboardListsScroll = {
  id: 'dashboard-lists-scroll',
  doc: 'Dashboard ListItem worklists have a bounded scroll area and the shared scroll-mask.',
  why: 'A long worklist must not stretch the dashboard; the mask makes content below the fold visible as a scroll affordance.',
  check: (files) => checkGroups(files, ({ host }) => {
    const parents = [host, ...ancestors(host)].filter(element);

    if (!parents.some((node) => jsxName(node) === 'DashboardPage')) return null;
    const card = parents.findIndex((node) => jsxName(node) === 'Card');
    const containers = card < 0 ? parents : parents.slice(0, card);

    return containers.some(scrollSurface) ? null : 'Bound the dashboard worklist with max-h-80 overflow-y-auto scroll-mask; keep a positive gap between its ListItem tiles.';
  }),
};

export default [listItemsHaveGap, dashboardListsScroll];
