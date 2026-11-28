// Two lists on one screen is a tab strip somebody did not build, and a status a reader picks from a
// dropdown is a tab strip somebody hid.
import { ast, jsxName, lineOf, read, rel, ts, visit } from '../lib/core.mjs';
import { isEl } from '../lib/components.mjs';

/** The kit's table body. One per screen area a reader is looking at. */
const TABLE = 'TableContent';

/** A page file, which is where this judgement belongs: a component rendering one table is fine wherever it lives. */
function isPage(file) {
  return /\/pages\/[A-Za-z0-9]+\.tsx$/.test(file);
}

/** A page OR a shared register view. Scoping the status rule to `/pages/` alone made it blind to five registers, because a table shared by a portfolio page and a project tab lives in `components/` and its filters go with it. The rule passed on those screens by seeing nothing, which is not the same as passing. */
function isRegisterSurface(file) {
  return isPage(file) || (/\/components\/[A-Za-z0-9]+\.tsx$/.test(file) && read(file).includes(TABLE));
}

function countRendered(src, name) {
  let total = 0;
  visit(src, (node) => {
    if (isEl(node) && jsxName(node) === name) total += 1;
  });

  return total;
}

const tablesShareOneTabStrip = {
  id: 'tables-share-one-tab-strip',
  doc: 'A page rendering more than one table puts each one behind a tab, never stacked down the screen.',
  why: 'Two tables stacked on one page is a tab strip nobody built: the reader scrolls past the first to find the second, neither has room, and the page has no single subject. Where the second table is genuinely part of the first screen it belongs behind a tab, which is what the pages that got this right already do.',
  check(files) {
    const out = [];

    for (const f of files.filter(isPage)) {
      const src = ast(f);
      const tables = countRendered(src, TABLE);

      if (tables < 2) continue;
      const panels = countRendered(src, 'TabsContent');

      if (panels >= tables) continue;
      out.push({
        file: rel(f),
        line: 1,
        message: `renders ${tables} tables behind ${panels} tab panels: put each table in its own <TabsContent> so the page has one subject at a time`,
      });
    }

    return out;
  },
};

/** A control that offers a fixed set of statuses to choose between. */
const STATUS_PICKER = /^(FilterDropdown|Combobox|Dropdown|Select)$/;

/** Reads like a status rather than a free-text or reference filter. */
const STATUS_NAME = /status|state|stage|phase/i;

const statusFilterIsTabs = {
  id: 'status-filter-is-tabs',
  doc: 'A list page filters by status with a tab strip, not a dropdown, when the statuses are few.',
  why: 'A status is the first cut a reader makes on a register, and hiding it inside a dropdown costs two clicks and shows no counts. As a tab strip it is one click and the reader can see how the work is distributed before touching anything. Past about five the strip stops fitting and a dropdown is right, so this reports and the author either converts it or silences it here with the count as the reason.',
  check(files) {
    const out = [];

    for (const f of files.filter(isRegisterSurface)) {
      const text = read(f);

      if (!text.includes(TABLE)) continue;

      if (text.includes('<Tabs')) continue;
      const src = ast(f);
      visit(src, (node) => {
        if (!isEl(node) || !STATUS_PICKER.test(jsxName(node) ?? '')) return;
        const attrs = node.attributes?.properties ?? [];

        const named = attrs.some((a) => {
          if (!ts.isJsxAttribute(a) || !a.initializer) return false;
          const key = a.name.getText();

          if (key !== 'name' && key !== 'label' && key !== 'aria-label') return false;

          return STATUS_NAME.test(a.initializer.getText());
        });

        if (!named) return;
        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart(src)),
          message:
            'a status filter on a list page reads better as a tab strip with counts than as a dropdown: convert it, or silence this line with the number of statuses as the reason if there are too many to fit',
        });
      });
    }

    return out;
  },
};

/** The kit's record list. One per group of linked records. */
const RECORD_LIST = 'LinkedRecords';

/** Object keys a tab item hangs its body on: `DetailTabs` items take `panel`, `DetailTables` take `content`. */
const TAB_BODY_KEYS = new Set(['panel', 'content']);

/** Test and story files render lists side by side on purpose, so they are not screens. */
const isFixture = (file) => /\.(test|stories|spec)\.tsx?$/.test(file);

/** Is this node inside a tab panel: a `<TabsContent>` element, or a `panel:` or `content:` property of a tab item? */
function insideTabPanel(node) {
  for (let up = node.parent; up; up = up.parent) {
    if (isEl(up) && jsxName(up) === 'TabsContent') return true;

    if (ts.isPropertyAssignment(up) && TAB_BODY_KEYS.has(up.name.getText())) return true;
  }

  return false;
}

/** The card surfaces a list can sit in, `DetailSection` being the record card every detail page uses. */
const CARD_NAMES = new Set(['Card', 'SectionCard', 'DetailPanel', 'DetailSection']);

/** The card around a node, or the file when it sits in none, so lists are only counted against the card they share. */
function enclosingSurface(node) {
  for (let up = node.parent; up; up = up.parent) {
    if (isEl(up) && CARD_NAMES.has(jsxName(up))) return up;
  }

  return node.getSourceFile();
}

/** The nearest `.map(...)` callback around a node, which is how a group per record type gets drawn. */
function enclosingMapCallback(node) {
  for (let up = node.parent; up; up = up.parent) {
    if (!ts.isArrowFunction(up) && !ts.isFunctionExpression(up)) continue;
    const call = up.parent;

    if (
      ts.isCallExpression(call) &&
      ts.isPropertyAccessExpression(call.expression) &&
      /^(map|flatMap)$/.test(call.expression.name.text)
    ) {
      return up;
    }
  }

  return null;
}

/** Does a callback hang its output on a tab item, so each pass through it is one tab and not one stacked block? */
function callbackBuildsTabs(callback) {
  let found = false;
  visit(callback, (node) => {
    if (ts.isPropertyAssignment(node) && TAB_BODY_KEYS.has(node.name.getText())) found = true;

    if (isEl(node) && jsxName(node) === 'TabsContent') found = true;
  });

  return found;
}

const linkedRecordsAreTabs = {
  id: 'linked-records-are-tabs',
  doc: 'Linked records grouped by type sit behind one tab each, never as groups stacked down the card.',
  why: 'A card that stacks Controls, then Risks, then Obligations makes the reader scroll past two empty states to reach the third, and three "No x linked." blocks read as a page that is broken. One tab per type shows one list at a time with its count on the label, and the card keeps the height of one list.',
  check(files) {
    const out = [];

    for (const f of files.filter((file) => !isFixture(file))) {
      if (!read(f).includes(RECORD_LIST)) continue;
      const src = ast(f);
      const loose = [];

      visit(src, (node) => {
        if (!isEl(node) || jsxName(node) !== RECORD_LIST) return;

        if (insideTabPanel(node)) return;
        const callback = enclosingMapCallback(node);

        if (callback && callbackBuildsTabs(callback)) return;
        loose.push({ node, repeated: callback !== null, card: enclosingSurface(node) });
      });

      // One list in a card is a list. Two in one card, or one drawn once per group, is a strip nobody built.
      for (const entry of loose) {
        const sharing = loose.filter((other) => other.card === entry.card).length;

        if (!entry.repeated && sharing < 2) continue;
        out.push({
          file: rel(f),
          line: lineOf(src, entry.node.getStart(src)),
          message: entry.repeated
            ? 'a LinkedRecords list drawn once per group down the card: put each group in its own tab (DetailTabs items with a `panel`)'
            : `${sharing} LinkedRecords lists stacked in one card outside any tab panel: give each group its own tab (DetailTabs items with a \`panel\`)`,
        });
      }
    }

    return out;
  },
};

/** Surfaces a mapped group is drawn as: one card per item, stacked. */
const GROUP_SURFACES = new Set(['Card', 'SectionCard', 'DetailSection', 'DetailPanel']);

/** What a titled group holds: a list or a table. `LinkedRecords` has its own rule. */
const COLLECTIONS = new Set(['RecordList', 'Table', 'TableContent', 'DataTable', 'ul', 'ol']);

/** A heading that titles a group. */
const HEADINGS = /^(h[1-6]|CardTitle|SectionTitle|Heading)$/;

/** The JSX a callback returns, looking through blocks and parentheses but never into a nested function. */
function returnedRoot(callback) {
  const body = callback.body;

  const starts = ts.isBlock(body)
    ? body.statements.filter(ts.isReturnStatement).map((statement) => statement.expression)
    : [body];

  let found = null;

  const walk = (node) => {
    if (found || !node) return;

    if (isEl(node) || ts.isJsxFragment(node)) {
      found = node;

      return;
    }

    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) return;
    node.forEachChild(walk);
  };

  starts.forEach(walk);

  return found;
}

/** A container laid out as several columns, where mapped cards sit side by side and nothing is stacked. */
const MULTI_COLUMN = /(^|[\s"'`:])grid-cols-[2-9]/;

/** Is the `.map(...)` rendered straight into a multi-column grid? */
function mappedIntoGrid(call) {
  for (let up = call.parent; up; up = up.parent) {
    if (ts.isJsxElement(up)) {
      const className = up.openingElement.attributes.properties.find(
        (attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText() === 'className',
      );

      return className ? MULTI_COLUMN.test(className.getText()) : false;
    }

    if (ts.isFunctionLike(up)) return false;
  }

  return false;
}

function containsElement(node, accepts) {
  let found = false;
  visit(node, (inner) => {
    if (isEl(inner) && accepts(jsxName(inner) ?? '')) found = true;
  });

  return found;
}

const groupsAreTabsNotStacked = {
  id: 'groups-are-tabs-not-stacked',
  doc: 'A mapped group of cards, lists or tables is never drawn one on top of the other: one tab per group, unless a rules-allow line says why.',
  why: 'Controls, then Risks, then Policies, each with its own heading and its own empty state, is three screens stacked into one. The reader scrolls past the groups they did not come for, empty groups read as a broken page, and the card is as tall as all of them together. A map that returns a card, or a heading with a list under it, is a stack. Put each group behind a tab with its count, or say in a rules-allow line why this one is meant to be read straight down.',
  check(files) {
    const out = [];

    for (const f of files.filter((file) => !isFixture(file))) {
      const src = ast(f);

      visit(src, (node) => {
        if (
          !ts.isCallExpression(node) ||
          !ts.isPropertyAccessExpression(node.expression) ||
          !/^(map|flatMap)$/.test(node.expression.name.text)
        ) {
          return;
        }

        const callback = node.arguments[0];

        if (!callback || !(ts.isArrowFunction(callback) || ts.isFunctionExpression(callback))) return;
        const root = returnedRoot(callback);

        if (!root) return;

        // Tab items and tab panels are the fix, and LinkedRecords has its own rule.
        if (insideTabPanel(node) || callbackBuildsTabs(callback)) return;

        if (containsElement(callback, (name) => name === RECORD_LIST)) return;

        // Side by side is a tile grid, not a stack.
        if (mappedIntoGrid(node)) return;
        const name = isEl(root) ? jsxName(root) : null;
        const card = name !== null && GROUP_SURFACES.has(name);

        const titled =
          containsElement(root, (inner) => HEADINGS.test(inner)) &&
          containsElement(root, (inner) => COLLECTIONS.has(inner));

        if (!card && !titled) return;
        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart(src)),
          message: card
            ? `a ${name} drawn once per item down the page: put each group in its own tab, or silence with a rules-allow line that says why it reads straight down`
            : 'a heading with a list or table under it drawn once per group: put each group in its own tab, or silence with a rules-allow line that says why it reads straight down',
        });
      });
    }

    return out;
  },
};

export default [tablesShareOneTabStrip, statusFilterIsTabs, linkedRecordsAreTabs, groupsAreTabsNotStacked];
