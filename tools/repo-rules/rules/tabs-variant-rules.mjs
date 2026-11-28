// Tabs use the component library's default strip (flat-primary). Choosing a variant brings back an older look.
import { isEl } from '../lib/components.mjs';
import { ast, attrText, getAttr, jsxName, lineOf, read, rel, visit } from '../lib/core.mjs';

export const tabsLibraryDefault = {
  id: 'tabs-library-default',
  doc: 'A <Tabs> passes no variant: the library default (flat-primary) is the standard. pill, line, flat and default are older looks (Manuel, 2026-10-15).',
  why: 'One tab look across every app, owned by the library, so a library change reaches every strip. A chosen variant pins a screen to a look the library has moved on from.',
  check(files) {
    const out = [];

    for (const f of files) {
      if (!f.endsWith('.tsx') || f.endsWith('.test.tsx')) continue;

      const src = ast(f);
      const lines = read(f).split('\n');

      visit(src, (node) => {
        // Scoped to <Tabs> by the AST: TableContent legitimately takes variant="panel" in the same files.
        if (!isEl(node) || jsxName(node) !== 'Tabs') return;

        const attr = getAttr(node, 'variant');

        if (!attr) return;

        const line = lineOf(src, attr.getStart());
        const value = attrText(attr);

        out.push({
          file: rel(f),
          line,
          message: `<Tabs variant=${value === null ? '{...}' : `"${value}"`}>: delete the variant, the library default is the standard`,
          snippet: lines[line - 1]?.trim(),
        });
      });
    }

    return out;
  },
};

export default [tabsLibraryDefault];
