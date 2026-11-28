// The register every user-facing string is written in: corporate and precise.
// Readers are legal, compliance and audit staff, so copy never chats, never speaks as "we", and
// never names a step longer than a short noun. A plain "you" is fine. See the org `copy-audit` skill.
import { ast, lineOf, rel, ts, visit } from '../lib/core.mjs';

/** String files: every sentence-like literal in them is copy. */
const COPY_FILE = /(?:^|\/)(?:[\w.-]*labels|[\w.-]*copy)\.tsx?$/;

/** JSX props that render as words in a component file. */
const COPY_ATTRS = new Set([
  'title',
  'description',
  'label',
  'placeholder',
  'heading',
  'subtext',
  'hint',
  'message',
  'emptyText',
  'emptyMessage',
  'helperText',
  'aria-label',
]);

export const PATTERNS = [
  {
    re: /\b(needs? you|waiting (?:on|for) you|up to you|we|our|ours|ourselves|let's)\b/i,
    say: (word) => `chatty or first-person wording ("${word}"); state it plainly, such as "Important" or "No items are pending."`,
  },
  {
    re: /\b(oops|sorry|uh-oh|awesome|hey|easy|easily|simply|just|no worries|get started|all set|caught up|a bit|stuff)\b/i,
    say: (word) => `colloquial wording ("${word}"); state the fact plainly`,
  },
  {
    re: /\b(?:[A-Za-z]+n't|(?:it|that|there|here|what|who|he|she)'s|[A-Za-z]+'(?:re|ve|ll|d))\b/i,
    say: (word) => `contraction ("${word}"); write the full form`,
  },
  {
    re: /!(?=\s|$)/,
    say: () => 'exclamation mark; copy states, it does not exclaim',
  },
];

/** The words of a string with its interpolations blanked, or null when it is not copy. */
function copyText(raw) {
  const text = raw.replace(/\s+/g, ' ').trim();

  return /[A-Za-z]{2}/.test(text) ? text : null;
}

function literalText(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;

  if (ts.isTemplateExpression(node)) {
    return node.head.text + node.templateSpans.map((span) => `{}${span.literal.text}`).join('');
  }

  return null;
}

/** True when the literal is a key, an import path or a type, which is never copy. */
function isNotCopyPosition(node) {
  const parent = node.parent;

  if (!parent) return false;

  return (
    ts.isImportDeclaration(parent) ||
    ts.isExportDeclaration(parent) ||
    ts.isLiteralTypeNode(parent) ||
    ts.isComputedPropertyName(parent) ||
    ts.isElementAccessExpression(parent) ||
    ((ts.isPropertyAssignment(parent) || ts.isPropertySignature(parent)) && parent.name === node)
  );
}

function stringsOf(file) {
  const source = ast(file);
  const found = [];
  const labelFile = COPY_FILE.test(file);

  visit(source, (node) => {
    if (labelFile) {
      const text = literalText(node);

      if (text !== null && !isNotCopyPosition(node)) {
        const clean = copyText(text);

        if (clean) found.push({ text: clean, line: lineOf(source, node.getStart()) });
      }

      return;
    }

    if (ts.isJsxText(node)) {
      const clean = copyText(node.text);

      if (clean) found.push({ text: clean, line: lineOf(source, node.getStart()) });

      return;
    }

    if (ts.isJsxAttribute(node) && COPY_ATTRS.has(node.name.getText()) && node.initializer) {
      const init = ts.isJsxExpression(node.initializer) ? node.initializer.expression : node.initializer;
      const text = init ? literalText(init) : null;
      const clean = text === null ? null : copyText(text);

      if (clean) found.push({ text: clean, line: lineOf(source, node.getStart()) });
    }
  });

  return found;
}

export const corporateCopyRegister = {
  id: 'corporate-copy-register',
  doc: 'NOVA CREATE HUB Kit and org `copy-audit` skill: user-facing copy is corporate and precise.',
  why: 'The readers are legal and compliance staff. Copy that chats, speaks as "we" or exclaims reads as a consumer product. A plain "you" is fine; twisting a sentence into the passive to avoid it is not.',
  check(files) {
    const out = [];

    for (const file of files) {
      if (!/\.tsx?$/.test(file) || /\.(test|spec|stories)\./.test(file)) continue;

      for (const { text, line } of stringsOf(file)) {
        for (const { re, say } of PATTERNS) {
          const match = re.exec(text);

          if (!match) continue;
          out.push({ file: rel(file), line, message: say(match[0]), snippet: text.slice(0, 120) });
          break;
        }
      }
    }

    return out;
  },
};

const STRUCTURE_KEYS = new Set(['steps', 'tabs', 'sections', 'phases']);

const MAX_STRUCTURE_NAME = 24;

export const shortStructureNames = {
  id: 'short-structure-names',
  severity: 'warn',
  doc: 'NOVA CREATE HUB Kit and org `copy-audit` skill: step, tab and section names are one to three words.',
  why: 'A long step name wraps the stepper into a ragged row and reads as a sentence, not a place.',
  check(files) {
    const out = [];

    for (const file of files) {
      if (!COPY_FILE.test(file) || /\.(test|spec)\./.test(file)) continue;
      const source = ast(file);

      visit(source, (node) => {
        if (
          !ts.isPropertyAssignment(node) ||
          !STRUCTURE_KEYS.has(node.name.getText()) ||
          !ts.isObjectLiteralExpression(node.initializer)
        ) {
          return;
        }

        for (const member of node.initializer.properties) {
          if (!ts.isPropertyAssignment(member) || !ts.isStringLiteral(member.initializer)) continue;
          const name = member.initializer.text;

          // A sentence (an empty-state message filed under `sections`) is copy, not a structure name.
          if (name.length <= MAX_STRUCTURE_NAME || name.endsWith('.')) continue;
          out.push({
            file: rel(file),
            line: lineOf(source, member.getStart()),
            message: `structure name is ${name.length} characters; keep it to ${MAX_STRUCTURE_NAME} or fewer`,
            snippet: name,
          });
        }
      });
    }

    return out;
  },
};

export default [corporateCopyRegister, shortStructureNames];
