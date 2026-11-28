// A page size says how many rows a screen shows. It is not a way to get around paging.
//
// A fetch in the hundreds exists for one of two reasons, and they are the same defect twice: to print
// as much as possible on one screen, or to filter the result in the browser. Both look like they work
// on a small dataset, because the cap is never reached. Then a real table arrives:
//
//   * the screen shows a truncated set and calls it the set. "Page 1 of 1" over 200 of 4000 rows is a
//     lie the reader has no way to detect;
//   * the filter beside it searches only the rows that were fetched, so a search for a record that
//     exists returns nothing, and the reader concludes the record does not exist;
//   * and the browser pays for all of it, on every keystroke, over the network, on a phone.
//
// The fix is always the same: ask the server for the rows you need, with a filter or a page, and let
// the server say how many there are.
//
// Note the shape of what this rule catches. A page size is the number the SERVER is asked for, so the
// defect hides behind a name as easily as behind a literal: `page_size: MAX_PAGE_SIZE` is the same
// fetch as `page_size: 200`, one indirection later. So the rule resolves the identifier, across the
// files it is given, rather than reading numbers off the line.
//
// A backend gap is never the reason. "The endpoint has no filter", "the list is not paginated yet":
// both name the real fix, which is in the backend. Fix it there if you have the backend, or hand the
// backend engineer the map (endpoint, the parameter the screen needs, the screen that needs it). A
// `rules-allow` whose reason blames the backend is refused, see BACKEND_EXCUSE.
//
// The one legitimate large page size is one the READER chose: a page-size dropdown whose options top
// out at 100 or 200. That value comes from state, so it never resolves to a literal here and is
// never reported. A constant such as MAX_PAGE_SIZE may exist as the top of that dropdown; it may not
// be passed as a fetch size.
import { BACKEND_EXCUSE, ast, lineOf, rel, ts, visit } from '../lib/core.mjs';

/**
 * One screenful. Above this a fetch is a whole-table fetch, whatever it is named.
 *
 * 50 rather than the default page size, because a deliberate override is legitimate: a month of a
 * calendar, a strip of tiles, a full option list that a picker genuinely needs. What is not
 * legitimate is a number chosen to reach the end of the table, and that number is in the hundreds.
 */
export const CEILING = 50;

/** The argument names that ask a server for a number of rows. */
const PAGE_ARG = new Set([
  'page_size',
  'pageSize',
  'per_page',
  'perPage',
  'page_limit',
  'pageLimit',
  'limit',
  'first',
]);

/** Sifting rows the browser already has. The other half of the same defect. */
const BROWSER_SIFT = /\.(filter|slice|splice|sort)\(/;

const numeric = (node) => (node && ts.isNumericLiteral(node) ? Number(node.text) : null);

/** `A.B` as the text `A.B`, or null when the expression is not a plain property read. */
function pathText(node) {
  if (!node) return null;

  if (ts.isIdentifier(node)) return node.text;

  if (ts.isPropertyAccessExpression(node)) {
    const left = pathText(node.expression);

    return left ? `${left}.${node.name.text}` : null;
  }

  return null;
}

/**
 * Every page-size-shaped value in the files given, resolved to a number where it can be.
 *
 * Two passes, because a call site and the constant it points at are usually in different files: the
 * first collects `const NAME = 200` and `const OBJ = { key: 200 }`, the second resolves each use
 * against them. An unresolvable name is left alone rather than guessed at, so a computed size is
 * simply not this rule's business.
 */
export function collectSizes(files) {
  const constants = new Map();
  const members = new Map();
  const rawMembers = [];

  for (const f of files) {
    const src = ast(f);

    visit(src, (node) => {
      if (!ts.isVariableStatement(node)) return;

      for (const decl of node.declarationList.declarations) {
        if (!ts.isIdentifier(decl.name)) continue;
        const line = lineOf(src, node.getStart());
        const value = numeric(decl.initializer);

        if (value !== null) {
          constants.set(decl.name.text, { value, file: rel(f), line });
          continue;
        }

        if (decl.initializer && ts.isObjectLiteralExpression(decl.initializer)) {
          for (const prop of decl.initializer.properties) {
            if (!ts.isPropertyAssignment(prop)) continue;
            rawMembers.push({
              path: `${decl.name.text}.${prop.name.getText().replace(/['"]/g, '')}`,
              init: prop.initializer,
              file: rel(f),
              line,
            });
          }
        }
      }
    });
  }

  // Second pass, because a size table usually points at a constant rather than repeating the number:
  // `const PAGE_SIZE = { filterOptions: MAX_PAGE_SIZE }` has to resolve through MAX_PAGE_SIZE.
  for (const m of rawMembers) {
    const path = pathText(m.init);
    const value = numeric(m.init) ?? (path ? constants.get(path)?.value : null);

    if (value !== null && value !== undefined) {
      members.set(m.path, { value, file: m.file, line: m.line });
    }
  }

  return { constants, members };
}

/** The number a page-argument value resolves to, following one name or one `object.key`, or null. */
function resolve(node, sizes) {
  const direct = numeric(node);

  if (direct !== null) return direct;

  const path = pathText(node);

  if (!path) return null;

  return sizes.constants.get(path)?.value ?? sizes.members.get(path)?.value ?? null;
}

export const noOversizedPageFetch = {
  id: 'no-oversized-page-fetch',
  refuseAllow: BACKEND_EXCUSE,
  doc: 'A page size is a screenful. Asking for the whole table is not pagination, however it is named.',
  why: 'A fetch in the hundreds silently caps the set the screen shows, makes any filter beside it search only the rows that happened to load, and moves the whole table over the network on every request. The server has a filter and a page; use them.',
  check(files) {
    const out = [];
    const sizes = collectSizes(files);

    for (const f of files) {
      if (/\.(test|spec)([.-][\w.-]*)?\.tsx?$/.test(f)) continue;

      const src = ast(f);
      const source = src.getFullText();
      // A file that sifts its own rows is the filtering case, and the message should say so.
      const sifts = BROWSER_SIFT.test(source);

      const report = (node, value, name) => {
        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart()),
          message: sifts
            ? `page_size ${name} asks the server for ${value} rows and this file filters the result in the browser: send the filter to the server and page the answer`
            : `page_size ${name} asks the server for ${value} rows, over the ${CEILING} a screenful allows: page it with the kit pager or infinite scroll. A missing server filter or page is a backend fix, never a reason`,
        });
      };

      visit(src, (node) => {
        if (!ts.isPropertyAssignment(node)) return;
        const key = node.name.getText().replace(/['"]/g, '');

        if (!PAGE_ARG.has(key)) return;
        const value = resolve(node.initializer, sizes);

        if (value !== null && value > CEILING) report(node, value, key);
      });
    }

    return out;
  },
};

// ---------------------------------------------------------------------------------------------
// no-browser-filtering
//
// Rows the server returned are filtered, sorted, sliced and paged BY THE SERVER. A browser that sifts
// them is working on whatever subset happened to load, so:
//
//   * a filter beside a paged list searches one page and reports "no results" for a record that
//     exists on page two;
//   * a count made with `.filter(...).length` counts the loaded rows, not the real total;
//   * `.slice(0, 3)` for "the latest three" fetched a page to show three, and `.sort()` reorders one
//     page as if it were the set;
//   * a `.slice(start, end)` pager over a fetched array is pagination pretending to be paging: the
//     server sent everything and the browser hides most of it.
//
// The fix is a query parameter: `ordering`, a filter, `page_size: 3`, the kit pager or infinite
// scroll. When the endpoint has no such parameter, that is a backend gap. Fix it in the backend, or
// send the backend engineer the map (the endpoint, the parameter needed, the screen that needs it).
// It is never a reason to sift in the browser, and a `rules-allow` that says it is gets refused.
//
// What counts as server rows: the result of a data hook (`useQuery`, `useQueryEndpoint`,
// `usePagedEndpoint`, `usePanelList`, `use*Query`, `use*List`, `use*Infinite*`), anything destructured
// from one, and anything derived from those within the same file (`const rows = q.data ?? []`). A
// list the code itself declared (a constant, the user's own selections) is not server rows and is
// left alone, as are `.map`, `.find` and `.some`, which read rows without discarding any.
// ---------------------------------------------------------------------------------------------

/** A hook whose return value is rows a server sent. */
const DATA_HOOK = /^use\w*(Query|Queries|Endpoint|Endpoints|List|Paged|Pages|Infinite\w*)$/;

/** Hooks whose names look like data but return none. */
const NOT_DATA = new Set(['useQueryClient', 'useIsFetching', 'usePageTitle', 'useSearchParams', 'useQueryState']);

/** Array methods that throw away, reorder or window rows. */
const SIFT = new Set(['filter', 'sort', 'toSorted', 'slice', 'splice', 'reverse', 'toReversed']);

function calleeName(call) {
  const e = call.expression;

  if (ts.isIdentifier(e)) return e.text;

  if (ts.isPropertyAccessExpression(e)) return e.name.text;

  return null;
}

/** Every identifier read inside `node`, as a set of names. */
function identifiersIn(node) {
  const names = new Set();

  const walk = (n) => {
    // `q.data` reads `q`; the property name `data` is not a variable and must not match one.
    if (ts.isIdentifier(n) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n)) names.add(n.text);
    ts.forEachChild(n, walk);
  };

  walk(node);

  return names;
}

/** Names bound by a declaration: `x`, or every name in `{ data, items: rows }` / `[a, b]`. */
function boundNames(name) {
  if (ts.isIdentifier(name)) return [name.text];

  return name.elements.flatMap((el) => (ts.isOmittedExpression(el) ? [] : boundNames(el.name)));
}

/** The names in this file that hold server rows, or something derived from them. */
export function serverRowNames(src) {
  const tracked = new Set();
  const decls = [];

  visit(src, (node) => {
    if (ts.isVariableDeclaration(node) && node.initializer) decls.push(node);
  });

  for (const d of decls) {
    let init = d.initializer;

    while (ts.isAwaitExpression(init) || ts.isParenthesizedExpression(init)) init = init.expression;

    const hook = ts.isCallExpression(init) ? calleeName(init) ?? '' : '';

    if (DATA_HOOK.test(hook) && !NOT_DATA.has(hook)) {
      for (const n of boundNames(d.name)) tracked.add(n);
    }
  }

  // Derivations, to a fixpoint: `const all = q.data ?? []` then `const recent = all`.
  let grew = true;

  while (grew) {
    grew = false;

    for (const d of decls) {
      const names = boundNames(d.name);

      if (names.every((n) => tracked.has(n))) continue;

      // A function that reads rows is not rows; `const held = (p) => patterns.can(p)` must not
      // turn everything filtered through it into server data.
      if (ts.isArrowFunction(d.initializer) || ts.isFunctionExpression(d.initializer)) continue;
      const reads = identifiersIn(d.initializer);

      if ([...reads].some((r) => tracked.has(r))) {
        for (const n of names) tracked.add(n);
        grew = true;
      }
    }
  }

  return tracked;
}

export const noBrowserFiltering = {
  id: 'no-browser-filtering',
  refuseAllow: BACKEND_EXCUSE,
  doc: 'Rows a server returned are filtered, sorted, counted and paged by the server, never in the browser.',
  why: 'The browser only has the rows that loaded, so a client-side filter, sort, count or slice pager works on a subset and presents it as the set. Send the filter, ordering or page size to the server. A backend that lacks the parameter is a backend fix (or a map handed to the backend engineer), never a reason to sift here.',
  check(files) {
    const out = [];

    for (const f of files) {
      if (/\.(test|spec)([.-][\w.-]*)?\.tsx?$/.test(f)) continue;

      const src = ast(f);
      const tracked = serverRowNames(src);

      if (!tracked.size) continue;
      const seen = new Set();

      visit(src, (node) => {
        if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return;
        const method = node.expression.name.text;

        if (!SIFT.has(method)) return;
        const receiver = node.expression.expression;
        const hit = [...identifiersIn(receiver)].find((n) => tracked.has(n));

        if (!hit) return;
        const line = lineOf(src, node.expression.name.getStart());
        const key = `${line}:${method}`;

        if (seen.has(key)) return;
        seen.add(key);

        const fix =
          method === 'filter'
            ? 'send the filter to the server as a query parameter'
            : method === 'slice' || method === 'splice'
              ? 'ask the server for that page or that page_size, or use the kit pager or infinite scroll'
              : 'send `ordering` to the server';

        out.push({
          file: rel(f),
          line,
          message: `.${method}() on server rows (${hit}) works on the rows that loaded, not the set: ${fix}. No such parameter is a backend fix, never a reason`,
        });
      });
    }

    return out;
  },
};

export default [noOversizedPageFetch, noBrowserFiltering];
