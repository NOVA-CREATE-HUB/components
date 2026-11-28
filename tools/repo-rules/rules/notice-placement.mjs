import {
  CARD_SURFACES,
  OVERLAY_SURFACES,
  TABLE_SURFACES,
  hasAncestor,
  isEl,
  resolveLocalImport,
} from '../lib/components.mjs';
import { ast, attrText, getAttr, jsxName, lineOf, rel, ts, visit } from '../lib/core.mjs';

const NOTICES = new Set(['Banner', 'Notice', 'BannerWithAction']);

const CONTAINERS = new Set([...CARD_SURFACES, ...TABLE_SURFACES, 'FormScreenCard', 'WizardSection']);

function componentBodies(source) {
  const bodies = new Map();

  for (const statement of source.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name && statement.body) {
      bodies.set(statement.name.text, statement.body);
    }

    if (ts.isVariableStatement(statement)) {
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isIdentifier(declaration.name) || !declaration.initializer) continue;
        const initial = declaration.initializer;

        if (ts.isArrowFunction(initial) || ts.isFunctionExpression(initial)) {
          bodies.set(declaration.name.text, initial.body);
        }
      }
    }
  }

  return bodies;
}

export const noticesOutsideSurfaces = {
  id: 'notices-outside-surfaces',
  doc: 'NOVA CREATE HUB Kit: a page notice sits at the top of the page, never inside cards, tables or their children. FieldError remains beside its field.',
  why: 'A page warning belongs to the page and must not interrupt a table or card body.',
  check(files) {
    const findings = new Map();
    const bodiesByFile = new Map();

    function bodies(file) {
      if (!bodiesByFile.has(file)) bodiesByFile.set(file, componentBodies(ast(file)));

      return bodiesByFile.get(file);
    }

    function inspect(file, node, surface, seen) {
      if (isEl(node)) {
        const name = jsxName(node);

        if (OVERLAY_SURFACES.has(name)) return;

        if (NOTICES.has(name)) {
          const line = lineOf(ast(file), node.getStart());

          findings.set(`${file}:${line}`, {
            file: rel(file),
            line,
            message: `<${name}> inside <${surface}>; move the notice to the top of the page`,
          });

          return;
        }

        if (/^[A-Z]/.test(name) && !CONTAINERS.has(name)) {
          const importedFile = resolveLocalImport(ast(file), name);
          const targetFile = importedFile ?? file;
          const targetBody = bodies(targetFile).get(name);
          const key = `${targetFile}:${name}`;

          if (targetBody && !seen.has(key)) {
            inspect(targetFile, targetBody, surface, new Set([...seen, key]));
          }
        }
      }

      node.forEachChild((child) => inspect(file, child, surface, seen));
    }

    for (const file of files) {
      if (!file.endsWith('.tsx') || /\.(test|spec)\.tsx$/.test(file)) continue;

      visit(ast(file), (node) => {
        if (!isEl(node) || !CONTAINERS.has(jsxName(node))) return;

        if (ts.isJsxElement(node)) {
          for (const child of node.children) inspect(file, child, jsxName(node), new Set());
        }
      });
    }

    return [...findings.values()];
  },
};

/** Page content a notice must come before: cards, tables, panels and the tab strip. */
const CONTENT = new Set([...CONTAINERS, 'Tabs', 'TabsList', 'DetailTabs', 'TabbedPanels', 'CardTabs']);

function containsContent(node) {
  if (isEl(node) && OVERLAY_SURFACES.has(jsxName(node))) return false;

  if (isEl(node) && CONTENT.has(jsxName(node))) return true;

  return node.getChildren().some(containsContent);
}

function containsNotice(node) {
  if (isEl(node) && OVERLAY_SURFACES.has(jsxName(node))) return false;

  if (isEl(node) && NOTICES.has(jsxName(node))) return true;

  return node.getChildren().some(containsNotice);
}

function pageFiles(files) {
  return files.filter((file) => file.endsWith('.tsx') && !/\.(test|spec|stories)\.tsx$/.test(file));
}

export const noticesAtPageTop = {
  id: 'notices-at-page-top',
  doc: 'NOVA CREATE HUB Kit: a page notice sits at the top of the page, under the header and before the tabs and every card or table. Never between content, never at the bottom.',
  why: 'A notice under the content is read last, after the reader has acted on the page it warns about; one between cards splits the content it belongs to.',
  check(files) {
    const findings = [];

    for (const file of pageFiles(files)) {
      const source = ast(file);

      visit(source, (node) => {
        if (!isEl(node) || !NOTICES.has(jsxName(node)) || hasAncestor(node, CONTAINERS)) return;
        let child = node;

        while (child.parent) {
          const parent = child.parent;

          if (isEl(parent) && OVERLAY_SURFACES.has(jsxName(parent))) return;

          if (ts.isJsxElement(parent) || ts.isJsxFragment(parent)) {
            const siblings = [...parent.children];
            const index = siblings.indexOf(child);

            if (index > 0 && siblings.slice(0, index).some(containsContent)) {
              findings.push({
                file: rel(file),
                line: lineOf(source, node.getStart()),
                message: `<${jsxName(node)}> after page content; move it to the top of the page, under the header and before the tabs`,
              });

              return;
            }
          }

          child = parent;
        }
      });
    }

    return findings;
  },
};

export const oneNoticePerPage = {
  id: 'one-notice-per-page',
  doc: 'NOVA CREATE HUB Kit: a page shows at most one notice. Several states compete for the one slot at the top: pick the first unmet one, as a ternary or a computed notice.',
  why: 'Stacked notices bury each other and push the content down; the reader acts on one state at a time.',
  check(files) {
    const findings = [];

    for (const file of pageFiles(files)) {
      const source = ast(file);

      visit(source, (node) => {
        if (!(ts.isJsxElement(node) || ts.isJsxFragment(node)) || hasAncestor(node, CONTAINERS)) return;
        // Alternatives in one ternary are one slot; siblings are separate notices that can all show.
        const slots = node.children.filter((child) => containsNotice(child) && !(isEl(child) && CONTENT.has(jsxName(child))));

        if (slots.length > 1) {
          findings.push({
            file: rel(file),
            line: lineOf(source, slots[1].getStart()),
            message: `${slots.length} notices side by side; a page shows one notice, at the top`,
          });
        }
      });
    }

    return findings;
  },
};

/** Is this node only on screen when something is true: a ternary, an `&&`, an `if`, or an early return? */
function isConditional(node) {
  let child = node;

  for (let up = node.parent; up; child = up, up = up.parent) {
    if (ts.isConditionalExpression(up) && up.condition !== child) return true;

    if (
      ts.isBinaryExpression(up) &&
      [ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken].includes(up.operatorToken.kind) &&
      up.right === child
    ) {
      return true;
    }

    if (ts.isIfStatement(up)) return true;

    if (ts.isFunctionLike(up) || ts.isSourceFile(up)) return false;
  }

  return false;
}

/** Variants that carry information rather than a state the reader must act on. */
const INFORMATIONAL = new Set(['info', 'neutral']);

export const noInformationalNotice = {
  id: 'no-informational-notice',
  doc: 'NOVA CREATE HUB Kit: a Banner or Notice reports a state, it never carries description copy. Static information belongs in the page or form description, a field hint or the empty state.',
  why: 'A notice that is always on screen with the same words is a description wearing an alert. It claims the loudest slot on the page for something the reader needs once, and it is the reason a screen opens with a coloured box before any content. Show a notice only when a state is true: a gate unmet, a failure, a deadline missed. Say the rest in the description.',
  check(files) {
    const findings = [];

    for (const file of files) {
      if (!file.endsWith('.tsx') || /\.(test|spec|stories)\.tsx$/.test(file)) continue;
      const source = ast(file);

      visit(source, (node) => {
        if (!isEl(node) || !NOTICES.has(jsxName(node))) return;
        const attribute = getAttr(node, 'variant');
        const variant = attribute ? attrText(attribute) : 'info';

        // A variant that is computed is a state report, not static copy.
        if (variant === null || !INFORMATIONAL.has(variant)) return;

        if (isConditional(node)) return;
        findings.push({
          file: rel(file),
          line: lineOf(source, node.getStart()),
          message: `<${jsxName(node)}> is always shown with the same ${variant} copy: that is a description, put it in the page or form description or a field hint`,
        });
      });
    }

    return findings;
  },
};

/** Elements whose children render in a popup rather than on the page. */
const POPUP_BODIES = new Set(['Popup', 'Modal', 'Dialog']);

export const noNoticeInPopup = {
  id: 'no-notice-in-popup',
  doc: 'NOVA CREATE HUB Kit: a popup carries no Banner or Notice. A failure shows as a toast or beside its field, information goes in the popup description.',
  why: 'A notice belongs at the top or bottom of a page. A popup has no page edge: the banner lands between the description and the first field, pushes the form down and sits in a 640px box where its text is cut off. Errors from a save are a toast and a field error; anything else is the description.',
  check(files) {
    const findings = [];

    for (const file of files) {
      if (!file.endsWith('.tsx') || /\.(test|spec|stories)\.tsx$/.test(file)) continue;
      const source = ast(file);

      visit(source, (node) => {
        if (!isEl(node) || !NOTICES.has(jsxName(node))) return;
        let inPopup = false;

        for (let up = node.parent; up; up = up.parent) {
          if (isEl(up) && POPUP_BODIES.has(jsxName(up))) inPopup = true;

          // The `banner` prop of a popup form renders inside the popup body.
          if (ts.isJsxAttribute(up) && up.name.getText() === 'banner') {
            const presentation = up.parent?.properties?.find(
              (sibling) => ts.isJsxAttribute(sibling) && sibling.name.getText() === 'presentation',
            );

            if (presentation && attrText(presentation) === 'popup') inPopup = true;
          }
        }

        if (!inPopup) return;
        findings.push({
          file: rel(file),
          line: lineOf(source, node.getStart()),
          message: `<${jsxName(node)}> inside a popup: use a toast for a failure, a field error beside the field, or the popup description`,
        });
      });
    }

    return findings;
  },
};

export default [noticesOutsideSurfaces, noticesAtPageTop, oneNoticePerPage, noInformationalNotice, noNoticeInPopup];
