// A form control has to match what the field IS. Two kinds of field can never be a free-text box:
// a reference to another record (you cannot type a UUID), and a closed set of values (you cannot
// guess the spelling the backend accepts). Both fail silently: the form submits, the API rejects
// or, worse, stores a value nothing else matches.
import { ast, getAttr, jsxName, lineOf, rel, ts, visit } from '../lib/core.mjs';

/**
 * Field names that are a reference to another record. Two shapes: an explicit `*_id`, and the bare
 * resource name DRF uses for a `PrimaryKeyRelatedField` (`category`, not `category_id`). Both
 * arrive at the client as an opaque string.
 */
const REFERENCE_SUFFIX = /_id$|_ids$/;

const REFERENCE_NAMES = new Set([
  'category', 'categories', 'collection', 'collections', 'branch', 'vendor', 'fund', 'budget',
  'work', 'item', 'copy', 'borrower', 'borrower_category', 'parent', 'location',
  'shelving_location', 'tag', 'tags', 'supplier', 'assignee', 'assigned_to', 'reviewer',
  'requested_by', 'approved_by', 'created_by', 'user', 'member', 'authority', 'licence', 'license',
  'purchase_order', 'invoice', 'loan', 'hold', 'fine', 'reservation', 'template', 'imprint',
  'publisher_ref', 'series', 'subject', 'classification', 'owner',
]);

/**
 * Field names that carry a closed set of values. The backend declares these as `choices`, so the
 * client must offer exactly that set and nothing else.
 */
const ENUM_NAMES = new Set([
  'status', 'state', 'access_level', 'type', 'kind', 'format', 'medium', 'condition', 'priority',
  'severity', 'frequency', 'role', 'permission_level', 'visibility', 'currency', 'language',
  'classification_system', 'loan_type', 'payment_method', 'reason', 'direction', 'source',
  'material_type', 'carrier_type', 'content_type', 'method', 'channel', 'period',
]);

/** Controls that render a free-text box. None of them can express either kind of field. */
const FREE_TEXT = new Set(['Input', 'Textarea', 'NumberInput', 'TextField', 'SearchInput']);

/** Controls that offer a fetched, searchable set. The only correct answer for a reference. */
const REFERENCE_OK = new Set(['Combobox', 'MultiCombobox', 'AsyncCombobox', 'EntityPicker']);

/** Controls that offer a fixed set. Correct for an enum; a Combobox is also acceptable there. */
const ENUM_OK = new Set([
  'Dropdown', 'Select', 'Combobox', 'RadioGroup', 'ChoiceCard', 'ChoiceCardGroup', 'Switch',
  'Checkbox', 'SegmentedControl', 'Tabs',
]);

function classify(name) {
  if (!name) return null;
  const bare = name.replace(REFERENCE_SUFFIX, '');

  if (REFERENCE_SUFFIX.test(name)) return 'reference';

  if (REFERENCE_NAMES.has(name) || REFERENCE_NAMES.has(bare)) return 'reference';

  if (ENUM_NAMES.has(name)) return 'enum';

  return null;
}

/** Every JSX element name rendered anywhere inside this node. */
function controlsWithin(node) {
  const found = [];
  visit(node, (n) => {
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) found.push(jsxName(n));
  });

  return found;
}

/**
 * The `name` a form field is bound to: `<FormField name="category">`, or a `Field` whose control
 * carries `name=` directly.
 */
function boundName(node) {
  const attr = getAttr(node, 'name');

  if (!attr || !attr.initializer) return null;
  const raw = attr.initializer.getText().replace(/^[{'"`]+|[}'"`]+$/g, '');

  return /^[a-z][a-z0-9_]*$/.test(raw) ? raw : null;
}

const referenceIsCombobox = {
  id: 'reference-field-is-combobox',
  doc: 'ui-patterns §6: a field that points at another record is chosen, never typed.',
  why: 'Nobody knows a record id. A text box there submits a value the backend cannot resolve.',
  check(files) {
    const out = [];

    for (const f of files.filter((x) => x.endsWith('.tsx'))) {
      const src = ast(f);
      visit(src, (node) => {
        if (!ts.isJsxSelfClosingElement(node) && !ts.isJsxOpeningElement(node)) return;
        const tag = jsxName(node);

        if (tag !== 'FormField' && tag !== 'Field') return;
        const name = boundName(node);

        if (classify(name) !== 'reference') return;

        const scope = ts.isJsxOpeningElement(node) ? node.parent : node;
        const rendered = controlsWithin(scope);

        if (rendered.some((c) => REFERENCE_OK.has(c))) return;
        const offender = rendered.find((c) => FREE_TEXT.has(c));

        if (!offender) return;
        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart()),
          message: `"${name}" is a reference to another record but renders <${offender}>. Fetch the options and use <Combobox>.`,
        });
      });
    }

    return out;
  },
};

const enumIsDropdown = {
  id: 'enum-field-is-dropdown',
  doc: 'ui-patterns §6: a closed set of values is picked from that set.',
  why: 'A typed enum value that differs by a character is stored and never matches anything again.',
  check(files) {
    const out = [];

    for (const f of files.filter((x) => x.endsWith('.tsx'))) {
      const src = ast(f);
      visit(src, (node) => {
        if (!ts.isJsxSelfClosingElement(node) && !ts.isJsxOpeningElement(node)) return;
        const tag = jsxName(node);

        if (tag !== 'FormField' && tag !== 'Field') return;
        const name = boundName(node);

        if (classify(name) !== 'enum') return;

        const scope = ts.isJsxOpeningElement(node) ? node.parent : node;
        const rendered = controlsWithin(scope);

        if (rendered.some((c) => ENUM_OK.has(c))) return;
        const offender = rendered.find((c) => FREE_TEXT.has(c));

        if (!offender) return;
        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart()),
          message: `"${name}" is a closed set of values but renders <${offender}>. Use <Dropdown> with the declared options.`,
        });
      });
    }

    return out;
  },
};

/**
 * The same mistake in a filter bar. Filters use descriptor objects rather than JSX, so the shape to
 * look for is a `kind` that is neither a picker nor a date.
 */
const filterReferenceIsCombobox = {
  id: 'filter-reference-is-combobox',
  doc: 'ui-patterns §6: filtering by a related record is a combobox, not a text box.',
  why: 'A text filter on a reference matches an id nobody can type, so the filter never returns.',
  check(files) {
    const out = [];
    const TEXTUAL = /['"](text|search|input|number)['"]/;

    for (const f of files.filter((x) => x.endsWith('.tsx') || x.endsWith('.ts'))) {
      const src = ast(f);
      visit(src, (node) => {
        if (!ts.isObjectLiteralExpression(node)) return;

        const prop = (n) =>
          node.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === n);

        const kind = prop('kind');
        const name = prop('name') ?? prop('id') ?? prop('field');

        if (!kind || !name) return;

        if (!TEXTUAL.test(kind.initializer.getText())) return;
        const raw = name.initializer.getText().replace(/^['"`]|['"`]$/g, '');
        const cls = classify(raw);

        if (!cls) return;
        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart()),
          message:
            cls === 'reference'
              ? `filter "${raw}" is a reference, use kind: 'combobox' fed by its list endpoint`
              : `filter "${raw}" is a closed set, use kind: 'select' with the declared options`,
        });
      });
    }

    return out;
  },
};

export default [referenceIsCombobox, enumIsDropdown, filterReferenceIsCombobox];
