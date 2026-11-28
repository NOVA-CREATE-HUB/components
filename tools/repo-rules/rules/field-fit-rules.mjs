// A field's control has to fit what the field MEANS, not only what it is named.
//
// A period typed as free text, an email with no email type, a count of days with no unit, a date
// as a text box: each submits fine and each is wrong for the reader. The declarative `RecordForm`
// used to make this the default, because a field with no `kind` is a text box. This reads the words
// in a field's name and label, decides what the field is, and says which control fits.
//
// By default it checks only the lines changed against the base branch, so it never blocks old
// code. `--since <ref>` narrows that diff, and `--full` walks every line, for a manual audit.
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

import { isEl } from '../lib/components.mjs';
import { ROOT, ast, getAttr, jsxName, lineOf, read, rel, ts, visit } from '../lib/core.mjs';

/** Split `period_label`, `observedAt` and `COPY.fields.periodLabel` into lowercase words. */
function words(text) {
  return text
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** The words in the last identifier of a copy reference, or all the words in a string. */
function wordsOfExpression(node) {
  if (!node) return [];

  if (ts.isStringLiteralLike(node)) return words(node.text);

  if (ts.isPropertyAccessExpression(node)) return words(node.name.text);

  if (ts.isElementAccessExpression(node)) return wordsOfExpression(node.argumentExpression);

  if (ts.isIdentifier(node)) return words(node.text);

  if (ts.isCallExpression(node)) return wordsOfExpression(node.expression);

  if (ts.isJsxExpression(node)) return wordsOfExpression(node.expression);

  return [];
}

/** `observed_at`, `sent_at`, `due_at`: a past participle or a due word before `at`, not `ends at`. */
function isMoment(tokens) {
  return tokens.some((token, position) => {
    if (token !== 'at' || position === 0) return false;
    const before = tokens[position - 1];

    return before.endsWith('ed') || ['sent', 'due', 'start', 'end', 'begin'].includes(before);
  });
}

const has = (tokens, ...wanted) => wanted.some((word) => tokens.includes(word));

/** Words that make a number a measure of something with a unit. */
const UNIT_WORDS = ['days', 'months', 'hours', 'weeks', 'years', 'minutes', 'seconds'];

/** Words that make a number a duration even without a unit word, such as a retention. */
const DURATION_WORDS = ['retention', 'duration', 'ttl', 'timeout'];

/** Words for a person, which a directory should supply. */
const PERSON_WORDS = [
  'owner',
  'assignee',
  'reviewer',
  'responsible',
  'auditee',
  'approver',
  'handler',
  'investigator',
  'recipient',
  'attendee',
  'attendees',
  'interviewee',
];

/** Words for another record or a closed set that a list should supply. */
const REFERENCE_WORDS = ['directorate', 'department', 'system', 'legislation', 'jurisdiction'];

const CHOICE_WORDS = [
  'status',
  'type',
  'category',
  'channel',
  'method',
  'basis',
  'priority',
  'severity',
  'frequency',
  'stage',
  'outcome',
  'direction',
  'mode',
];

/** Plural nouns that hold several entries, which a single text box cannot. */
const LIST_WORDS = ['recipients', 'processors', 'categories', 'attendees', 'tags', 'keywords', 'emails', 'members'];

/**
 * What a field means, from its words, and the control that fits it. The first match wins, so the
 * order puts the most specific meaning first.
 */
function judge(tokens, kind) {
  const plainText = kind === 'text' || kind === 'textarea';
  const plainNumber = kind === 'number';

  if (!plainText && !plainNumber) return null;

  if (has(tokens, 'email') && plainText) {
    return { meaning: 'an email address', use: "`kind: 'email'` (or `type=\"email\"`)" };
  }

  if (has(tokens, 'phone', 'mobile', 'telephone') && plainText) {
    return { meaning: 'a phone number', use: '`PhoneNumberInput`' };
  }

  if (has(tokens, 'currency') && plainText) {
    return { meaning: 'a currency', use: '`Combobox` over `currencyOptions()` from `@nova/kit/form/currencyOptions`' };
  }

  if (has(tokens, 'country') && plainText) return { meaning: 'a country', use: '`CountrySelector`' };

  if (has(tokens, 'percent', 'pct', 'percentage')) {
    return { meaning: 'a percentage', use: "`kind: 'percent'` (or a number input with a `%` `UnitSuffix`)" };
  }

  if (has(tokens, 'period', 'year', 'quarter', 'fiscal') && !has(tokens, 'type', 'days', 'months', 'window', 'interval')) {
    return { meaning: 'a reporting period', use: "`kind: 'period'` (the kit `PeriodPicker`)" };
  }

  if (plainText && has(tokens, 'date', 'deadline') && !has(tokens, 'update', 'updated')) {
    return { meaning: 'a date', use: "`kind: 'date'` (`DateSelector`)" };
  }

  if (plainText && isMoment(tokens)) {
    return { meaning: 'a moment in time', use: '`DateTimeSelector` from `@nova/kit/form/DateTimeSelector`' };
  }

  if (plainNumber && has(tokens, ...UNIT_WORDS)) {
    return { meaning: 'a measure with a unit', use: 'the `unit` option, or a `UnitSuffix` on the input' };
  }

  if (plainNumber && has(tokens, ...DURATION_WORDS)) {
    return { meaning: 'a duration', use: 'a number with a `unit`, never free text' };
  }

  // A textarea holds prose, so only a single-line box is mistaken for a list.
  if (kind === 'text' && has(tokens, ...LIST_WORDS)) {
    return { meaning: 'a list of entries', use: '`ListField`, `NumberListInput` or a multi-select `Combobox`' };
  }

  if (plainText && has(tokens, ...PERSON_WORDS)) {
    return { meaning: 'a person', use: 'a `Combobox` over the user directory (`useUserOptions`)' };
  }

  if (plainText && has(tokens, ...REFERENCE_WORDS)) {
    return { meaning: 'a record from a register', use: 'a `Combobox` over that register' };
  }

  if (plainText && kind !== 'textarea' && has(tokens, ...CHOICE_WORDS) && !has(tokens, 'note', 'description', 'reason')) {
    return { meaning: 'a choice from a fixed set', use: 'a `Dropdown`, or `RadioGroup` for two or three options' };
  }

  return null;
}

/** Native date and time input types, which the kit's selectors replace. */
const NATIVE_TEMPORAL = /^(date|datetime-local|time|month|week)$/;

/** Lines added or changed against the base branch, per absolute file path. Null when there is no git base. */
let changed;

function changedLines() {
  if (changed !== undefined) return changed;
  changed = null;

  try {
    const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    let base = 'HEAD';
    const since = process.argv.indexOf('--since');

    // `--since <ref>` narrows the diff, for example `--since HEAD~3` or `--since HEAD` for uncommitted work.
    const candidates = since > -1 ? [process.argv[since + 1]] : ['origin/dev', 'origin/main'];

    for (const candidate of candidates) {
      try {
        base = since > -1 ? git('rev-parse', candidate) : git('merge-base', 'HEAD', candidate);
        break;
      } catch {
        // Try the next candidate.
      }
    }

    const diff = git('diff', '-U0', '--no-color', base);
    const untracked = git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean);
    const map = new Map();
    let file = null;

    for (const line of diff.split('\n')) {
      const header = /^\+\+\+ b\/(.+)$/.exec(line);

      if (header) {
        file = path.join(ROOT, header[1]);
        map.set(file, new Set());
        continue;
      }

      const hunk = /^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/.exec(line);

      if (hunk && file) {
        const start = Number(hunk[1]);
        const count = hunk[2] === undefined ? 1 : Number(hunk[2]);

        for (let n = start; n < start + count; n += 1) map.get(file).add(n);
      }
    }

    // A file git has never seen is all new.
    for (const added of untracked) map.set(path.join(ROOT, added), 'all');
    changed = map;
  } catch {
    changed = null;
  }

  return changed;
}

/** Was any line from `start` to `end` touched? Everything counts under `--full` or without git. */
export function touched(file, start, end) {
  if (process.argv.includes('--full')) return true;
  const map = changedLines();

  if (map === null) return true;
  const lines = map.get(file);

  if (lines === undefined) return false;

  if (lines === 'all') return true;

  for (let line = start; line <= end; line += 1) if (lines.has(line)) return true;

  return false;
}

/** The unit option counts as having a unit, so a measure with one is fine. */
const hasProp = (props, name) => name in props;

/** `FormField`-shaped literals: an object with a string `name` and a `label`. */
function declaredFields(src) {
  const found = [];
  visit(src, (node) => {
    if (!ts.isObjectLiteralExpression(node)) return;

    const props = Object.fromEntries(
      node.properties.filter(ts.isPropertyAssignment).map((property) => [property.name.getText(src), property.initializer]),
    );

    if (!props.name || !props.label || !ts.isStringLiteralLike(props.name)) return;
    const kind = props.kind ? (ts.isStringLiteralLike(props.kind) ? props.kind.text : 'other') : 'text';
    found.push({ node, props, kind, name: props.name.text });
  });

  return found;
}

/** The label text nearest an input: the `FieldLabel` of its `Field`, else its `aria-label`. */
function nearbyLabel(node) {
  const tokens = [];

  for (let up = node.parent; up; up = up.parent) {
    if (ts.isJsxElement(up) && jsxName(up.openingElement) === 'Field') {
      visit(up, (inner) => {
        if (ts.isJsxElement(inner) && jsxName(inner.openingElement) === 'FieldLabel') {
          for (const child of inner.children) {
            if (ts.isJsxExpression(child)) tokens.push(...wordsOfExpression(child.expression));
          }
        }
      });
      break;
    }

    if (ts.isFunctionLike(up)) break;
  }

  return tokens;
}

/** The words a hand-written input carries in its aria-label, placeholder and bound value. */
function inputWords(node) {
  const tokens = [];

  for (const name of ['aria-label', 'placeholder']) {
    const attribute = getAttr(node, name);

    if (attribute?.initializer && ts.isJsxExpression(attribute.initializer)) {
      tokens.push(...wordsOfExpression(attribute.initializer.expression));
    } else if (attribute?.initializer && ts.isStringLiteral(attribute.initializer)) {
      tokens.push(...words(attribute.initializer.text));
    }
  }

  const value = getAttr(node, 'value');

  if (value?.initializer && ts.isJsxExpression(value.initializer)) {
    tokens.push(...wordsOfExpression(value.initializer.expression));
  }

  return [...tokens, ...nearbyLabel(node)];
}

/** `type="number"` and friends, from a JSX attribute. */
function inputType(node) {
  const attribute = getAttr(node, 'type');

  if (!attribute?.initializer) return 'text';

  if (ts.isStringLiteral(attribute.initializer)) return attribute.initializer.text;

  return 'other';
}

export const fieldFitsMeaning = {
  id: 'field-fits-meaning',
  doc: 'A field uses the control that fits what it means: a period picker, an email input, a number with its unit, a date selector, a list or a picker, never a plain text box. Checks changed lines by default; pass --full for the whole codebase.',
  why: 'A period typed as free text, a count of days with no unit and an email with no email type all submit and all read wrong. The declarative RecordForm makes a plain text box the default, so the mistake costs nothing to make. This reads the words in a field name and label, decides what the field means, and names the control that fits. A backend that stores the value as plain text can still be right to keep a text box: say so in a rules-allow line.',
  check(files) {
    const out = [];

    for (const f of files.filter((file) => file.endsWith('.tsx') && !/\.(test|spec|stories)\.tsx$/.test(file))) {
      if (f.endsWith('RecordForm.tsx')) continue;
      const src = ast(f);

      for (const { node, props, kind, name } of declaredFields(src)) {
        // A number that already carries a unit says what it measures.
        if (kind === 'number' && hasProp(props, 'unit')) continue;
        const tokens = [...words(name), ...wordsOfExpression(props.label)];
        const verdict = judge(tokens, kind);

        if (!verdict) continue;
        const start = lineOf(src, node.getStart(src));
        const end = lineOf(src, node.getEnd());

        if (!touched(f, start, end)) continue;
        out.push({
          file: rel(f),
          line: start,
          message: `field "${name}" reads as ${verdict.meaning} but is a plain ${kind === 'textarea' ? 'textarea' : kind === 'number' ? 'number input' : 'text input'}: use ${verdict.use}`,
        });
      }

      visit(src, (node) => {
        if (!isEl(node)) return;
        const tag = jsxName(node);

        if (tag !== 'Input' && tag !== 'Textarea') return;
        const opening = ts.isJsxElement(node) ? node.openingElement : node;
        const start = lineOf(src, node.getStart(src));
        const end = lineOf(src, node.getEnd());

        if (!touched(f, start, end)) return;
        const type = tag === 'Input' ? inputType(opening) : 'text';

        if (NATIVE_TEMPORAL.test(type)) {
          out.push({
            file: rel(f),
            line: start,
            message: `a native type="${type}" input: use \`DateSelector\`, \`TimeSelector\` or \`DateTimeSelector\``,
          });

          return;
        }

        const kind = tag === 'Textarea' ? 'textarea' : type === 'number' ? 'number' : type === 'text' ? 'text' : null;

        if (kind === null) return;

        const verdict = judge(inputWords(opening), kind);

        if (!verdict) return;

        // An input that already shows its unit or percent sign says what it measures.
        if (getAttr(opening, 'trailingIcon') && /unit|percentage/.test(verdict.meaning)) return;
        out.push({
          file: rel(f),
          line: start,
          message: `an input that reads as ${verdict.meaning} is a plain ${kind === 'number' ? 'number' : kind} input: use ${verdict.use}`,
        });
      });

      // Typed lists: a comma-separated string split into entries inside a form file.
      visit(src, (node) => {
        if (
          !ts.isCallExpression(node) ||
          !ts.isPropertyAccessExpression(node.expression) ||
          node.expression.name.text !== 'split' ||
          !node.arguments[0] ||
          !ts.isStringLiteralLike(node.arguments[0]) ||
          node.arguments[0].text !== ','
        ) {
          return;
        }

        if (!/<(Input|Textarea|RecordForm)\b/.test(read(f))) return;
        const line = lineOf(src, node.getStart(src));

        if (!touched(f, line, line)) return;
        out.push({
          file: rel(f),
          line,
          message: 'a comma-separated string split into entries: use `NumberListInput`, `ListField` or a multi-select `Combobox`, never typed separators',
        });
      });
    }

    return out;
  },
};

export default [fieldFitsMeaning];
