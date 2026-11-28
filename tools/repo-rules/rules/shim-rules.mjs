// No shims (Manuel, 2026-10-15): "no shims, no thin shims: it's just confusing and misleading."
// A file or wrapper that exists only to point at something else gives one thing two names and a
// second place to look. Callers import the real thing and the shim is deleted.
import { ast, lineOf, rel, ts } from '../lib/core.mjs';

const isIndex = (file) => /(?:^|[/\\])index\.tsx?$/.test(file);

/** A path that stays inside the folder of the file that reads it: `./x`, `./x/y`. */
const staysInFolder = (specifier) => /^\.\/[^.]/.test(specifier) || specifier === '.' || specifier === './';

/** Local names the file imports, mapped to the module they come from. */
function importedNames(source) {
  const names = new Map();

  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
    const from = statement.moduleSpecifier.text;
    const clause = statement.importClause;

    if (!clause) continue;

    if (clause.name) names.set(clause.name.text, from);

    const bindings = clause.namedBindings;

    if (bindings && ts.isNamespaceImport(bindings)) names.set(bindings.name.text, from);

    if (bindings && ts.isNamedImports(bindings)) {
      for (const element of bindings.elements) names.set(element.name.text, from);
    }
  }

  return names;
}

/** The identifier a dotted reference starts from: `a.b.c` gives `a`. */
function rootOf(node) {
  let current = node;

  while (ts.isPropertyAccessExpression(current)) current = current.expression;

  return ts.isIdentifier(current) ? current.text : null;
}

/**
 * The sources a statement re-exports from, or null when the statement is real code.
 * A re-export is an `export ... from`, an `export { x }` of an imported name, `export default x` of an
 * imported name, or `export const X = imported.X`.
 */
function reexportSources(statement, imports) {
  if (ts.isExportDeclaration(statement)) {
    if (statement.moduleSpecifier && ts.isStringLiteral(statement.moduleSpecifier)) return [statement.moduleSpecifier.text];

    const clause = statement.exportClause;

    if (!clause || !ts.isNamedExports(clause)) return null;
    const local = clause.elements.map((element) => (element.propertyName ?? element.name).text);

    return local.every((name) => imports.has(name)) ? local.map((name) => imports.get(name)) : null;
  }

  if (ts.isExportAssignment(statement)) {
    const root = ts.isIdentifier(statement.expression) ? statement.expression.text : rootOf(statement.expression);

    return root && imports.has(root) ? [imports.get(root)] : null;
  }

  if (ts.isVariableStatement(statement)) {
    const sources = [];

    for (const declaration of statement.declarationList.declarations) {
      const init = declaration.initializer;
      const root = init && (ts.isIdentifier(init) ? init.text : rootOf(init));

      if (!root || !imports.has(root)) return null;
      sources.push(imports.get(root));
    }

    return sources;
  }

  return null;
}

/** The first statement of a module that only re-exports, or null when the module does real work. */
function moduleShim(file, source) {
  const imports = importedNames(source);
  const sources = [];
  let first = null;

  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) continue;
    const found = reexportSources(statement, imports);

    if (found === null) return null;
    sources.push(...found);
    first ??= statement;
  }

  if (!first) return null;

  // A barrel gathers the files of its own folder, which is its job; one that reaches out is a shim.
  if (isIndex(file) && sources.every(staysInFolder)) return null;

  return first;
}

const functionBody = (node) => {
  if (!node.body) return null;

  if (!ts.isBlock(node.body)) return node.body;

  const [only, ...rest] = node.body.statements;

  if (rest.length || !only) return null;

  if (ts.isReturnStatement(only) || ts.isExpressionStatement(only)) return only.expression ?? null;

  return null;
};

const unwrap = (expression) => {
  let current = expression;

  while (current && (ts.isParenthesizedExpression(current) || ts.isAwaitExpression(current))) current = current.expression;

  return current;
};

/** Parameter names a wrapper hands over: `props`, `{ a, b }`, `{ a, ...rest }` or several plain names. */
function parameterNames(node) {
  const names = [];
  let rest = null;

  for (const parameter of node.parameters) {
    if (ts.isIdentifier(parameter.name)) {
      names.push(parameter.name.text);
    } else if (ts.isObjectBindingPattern(parameter.name)) {
      for (const element of parameter.name.elements) {
        if (!ts.isIdentifier(element.name) || element.propertyName) return null;

        if (element.dotDotDotToken) rest = element.name.text;
        else names.push(element.name.text);
      }
    } else {
      return null;
    }
  }

  return { names, rest, destructured: node.parameters.some((parameter) => !ts.isIdentifier(parameter.name)) };
}

function calleeIsImport(name, imports) {
  return Boolean(name) && imports.has(name);
}

/** A call `other(a, b)` that forwards the wrapper's own parameters in order, to an imported function. */
function isForwardingCall(call, params, imports) {
  const root = ts.isIdentifier(call.expression) ? call.expression.text : rootOf(call.expression);

  if (!calleeIsImport(root, imports) || params.destructured) return false;
  const passed = call.arguments.map((arg) => (ts.isIdentifier(arg) ? arg.text : null));

  return passed.length === params.names.length && passed.every((name, index) => name === params.names[index]);
}

/** A JSX element `<Other {...props} />` or `<Other a={a} b={b} />` that forwards the wrapper's props, to an import. */
function isForwardingJsx(element, params, imports) {
  const opening = ts.isJsxElement(element) ? element.openingElement : element;
  const tag = opening.tagName;
  const root = ts.isIdentifier(tag) ? tag.text : ts.isPropertyAccessExpression(tag) ? rootOf(tag) : null;

  if (!calleeIsImport(root, imports)) return false;

  const children = ts.isJsxElement(element) ? element.children.filter((c) => !(ts.isJsxText(c) && !c.text.trim())) : [];

  const childrenForwarded = children.every((child) => {
    if (!ts.isJsxExpression(child) || !child.expression) return false;
    const text = child.expression.getText();

    return text === 'children' || params.names.some((name) => text === `${name}.children`);
  });

  if (!childrenForwarded) return false;

  const wholeProps = params.names.length === 1 && !params.destructured ? params.names[0] : null;
  const forwarded = new Set();

  for (const property of opening.attributes.properties) {
    if (ts.isJsxSpreadAttribute(property)) {
      const spread = property.expression.getText();

      if (spread !== wholeProps && spread !== params.rest) return false;
      forwarded.add(spread);
    } else if (ts.isJsxAttribute(property)) {
      const value = property.initializer;
      const name = property.name.getText();

      if (!value || !ts.isJsxExpression(value) || value.expression?.getText() !== name) return false;

      if (!params.names.includes(name)) return false;
      forwarded.add(name);
    } else {
      return false;
    }
  }

  const needed = wholeProps ? [wholeProps] : [...params.names.filter((name) => name !== 'children'), ...(params.rest ? [params.rest] : [])];

  return needed.every((name) => forwarded.has(name)) && forwarded.size === needed.length;
}

function passThrough(node, imports) {
  const expression = unwrap(functionBody(node));

  if (!expression) return false;
  const params = parameterNames(node);

  // Nothing to forward means nothing to call a pass-through: `() => store.get()` is an accessor.
  if (!params || (!params.names.length && !params.rest)) return false;

  if (ts.isCallExpression(expression)) return isForwardingCall(expression, params, imports);

  if (ts.isJsxSelfClosingElement(expression) || ts.isJsxElement(expression)) return isForwardingJsx(expression, params, imports);

  return false;
}

function wrapperName(node) {
  if (node.name) return node.name.getText();
  const parent = node.parent;

  return parent && ts.isVariableDeclaration(parent) ? parent.name.getText() : null;
}

export const noThinShim = {
  id: 'no-thin-shim',
  doc: 'Owner order, 2026-10-15: no shims, no thin shims. A file that only re-exports, or a component or function that only forwards its props or arguments to one import, is deleted and callers import the real thing.',
  why: 'A shim gives one thing two names and a second place to look, so a reader opens it expecting logic and finds a pointer. An `index.ts` that gathers the files of its own folder is a barrel, not a shim.',
  check(files) {
    const out = [];

    for (const file of files) {
      if (!/\.tsx?$/.test(file) || /\.(test|spec|stories)\./.test(file)) continue;
      const source = ast(file);
      const shim = moduleShim(file, source);

      if (shim) {
        out.push({
          file: rel(file),
          line: lineOf(source, shim.getStart()),
          message: 'file only re-exports other modules: delete it and import from the source',
          snippet: shim.getText().split('\n')[0],
        });

        continue;
      }

      const imports = importedNames(source);

      const walk = (node) => {
        // Only a named function is a shim; an inline callback `(e) => format(e)` is an argument, not a name.
        if (
          (ts.isFunctionDeclaration(node) ||
            ((ts.isArrowFunction(node) || ts.isFunctionExpression(node)) && ts.isVariableDeclaration(node.parent))) &&
          passThrough(node, imports)
        ) {
          out.push({
            file: rel(file),
            line: lineOf(source, node.getStart()),
            message: `${wrapperName(node) ?? 'function'} only forwards its props or arguments to one import: use the import directly`,
            snippet: node.getText().split('\n')[0].slice(0, 120),
          });
        }

        node.forEachChild(walk);
      };

      walk(source);
    }

    return out;
  },
};

export default [noThinShim];
