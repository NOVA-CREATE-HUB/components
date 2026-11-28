// A count on a tab is a Badge after the label, never text glued onto it.
import { isEl } from '../lib/components.mjs';
import { ast, getAttr, jsxName, lineOf, read, rel, ts, visit } from '../lib/core.mjs';

const isFixture = (file) => /\.(test|stories|spec)\.tsx?$/.test(file);

/** A bracket that opens a count, at the end of a text piece. */
const OPEN = /[([]\s*$/;

/** A bracket that closes a count, at the start of a text piece. */
const CLOSE = /^\s*[)\]]/;

/** A whole bracketed integer inside one piece of text. */
const INLINE = /[([]\s*\d+\s*[)\]]/;

/** Intrinsic elements a hand-built count pill is made from. */
const PILL_TAGS = new Set(['span', 'div', 'b', 'strong', 'em', 'i', 'small']);

/** The literal text pieces of an expression in source order: strings and the text parts of templates. */
function literalPieces(node) {
  const pieces = [];

  const walk = (child) => {
    if (ts.isStringLiteral(child) || ts.isNoSubstitutionTemplateLiteral(child)) pieces.push(child.text);
    else if (ts.isTemplateHead(child) || ts.isTemplateMiddle(child) || ts.isTemplateTail(child)) pieces.push(child.text);
    ts.forEachChild(child, walk);
  };

  walk(node);

  return pieces;
}

/** True when literal pieces wrap a value in brackets, which is a count written into the label. */
function bracketsACount(pieces) {
  if (pieces.some((piece) => INLINE.test(piece))) return true;

  return pieces.some(
    (piece, index) => OPEN.test(piece) && pieces.slice(index + 1).some((later) => CLOSE.test(later)),
  );
}

/** `Label ({n})` written as JSX text around an expression: the open bracket, an expression, the close bracket. */
function textWrapsExpression(children) {
  let open = false;
  let expression = false;

  for (const child of children) {
    if (ts.isJsxText(child)) {
      const text = child.text;

      if (INLINE.test(text)) return child;

      if (open && expression && CLOSE.test(text)) return child;

      if (OPEN.test(text)) {
        open = true;
        expression = false;
      } else if (text.trim() !== '') {
        open = false;
      }
    } else if (ts.isJsxExpression(child) && open) {
      expression = true;
    }
  }

  return null;
}

/** A styled intrinsic element standing in for the Badge: rounded, filled or outlined. */
function isHandBuiltPill(node) {
  if (!ts.isJsxElement(node) && !ts.isJsxSelfClosingElement(node)) return false;

  const name = jsxName(node);

  if (!name || !PILL_TAGS.has(name)) return false;
  const attr = getAttr(node, 'className');
  const text = attr?.initializer?.getText() ?? '';

  return /\brounded(-\w+)?\b/.test(text) && /\bbg-|\bborder\b/.test(text);
}

/** Does the pill hold an expression, which is what makes it a count and not decoration? */
function holdsExpression(node) {
  return ts.isJsxElement(node) && node.children.some((child) => ts.isJsxExpression(child));
}

/** The property names of an object literal. */
function propertyNames(object) {
  return object.properties.flatMap((property) => (property.name && ts.isIdentifier(property.name) ? [property.name.text] : []));
}

/** Object keys that make an object literal a tab item rather than an option. */
const TAB_BODY_KEYS = ['panel', 'content'];

export const tabCountsUseBadge = {
  id: 'tab-counts-use-badge',
  doc: 'A tab names itself once. A count on a tab is an integer in a <Badge> child after the label, never bracketed text, a label and count joined in a string, or a hand-styled span.',
  why: 'Text such as "Review (3)" makes the count part of the label: it is read as one string, cannot be styled as a count, and each screen invents its own brackets and pill. The library Badge is the one count shape, it carries the tab strip tokens, and a zero is still shown as a badge so the reader sees that the tab is empty rather than unknown.',
  check(files) {
    const out = [];

    for (const f of files) {
      if (!f.endsWith('.tsx') || isFixture(f)) continue;
      const text = read(f);

      if (!text.includes('TabsTrigger') && !text.includes('panel') && !text.includes('content')) continue;
      const src = ast(f);
      const lines = text.split('\n');

      const report = (node, message) => {
        const line = lineOf(src, node.getStart(src));
        out.push({ file: rel(f), line, message, snippet: lines[line - 1]?.trim() });
      };

      visit(src, (node) => {
        if (isEl(node) && jsxName(node) === 'TabsTrigger' && ts.isJsxElement(node)) {
          visit(node, (inner) => {
            if (ts.isJsxElement(inner) || ts.isJsxFragment(inner)) {
              const wrapped = textWrapsExpression(inner.children);

              if (wrapped) {
                report(
                  wrapped,
                  'a tab count is written as bracketed text after the label: keep the label alone and render the integer as <Badge variant="neutral">{count}</Badge>',
                );
              }
            }

            if (ts.isJsxExpression(inner) && inner.expression && bracketsACount(literalPieces(inner.expression))) {
              report(
                inner,
                'a tab label and its count are joined in one string: keep the label alone and render the integer as <Badge variant="neutral">{count}</Badge>',
              );
            }

            if (isHandBuiltPill(inner) && holdsExpression(inner)) {
              report(
                inner,
                'a tab count is drawn as a hand-styled element: use <Badge variant="neutral">{count}</Badge>, the library count shape',
              );
            }
          });
        }

        if (ts.isObjectLiteralExpression(node)) {
          const names = propertyNames(node);

          if (!names.includes('label') || !TAB_BODY_KEYS.some((key) => names.includes(key))) return;

          const label = node.properties.find(
            (property) => ts.isPropertyAssignment(property) && ts.isIdentifier(property.name) && property.name.text === 'label',
          );

          if (label && ts.isPropertyAssignment(label) && bracketsACount(literalPieces(label.initializer))) {
            report(
              label,
              'a tab item label carries its count in the string: pass the count separately and render it as a Badge after the label',
            );
          }
        }
      });
    }

    return out;
  },
};

export default [tabCountsUseBadge];
