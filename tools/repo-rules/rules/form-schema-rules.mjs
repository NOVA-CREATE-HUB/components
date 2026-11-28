// Forms hold their values in react-hook-form and validate them with a zod schema; endpoints parse what the server returns.
import { ast, jsxName, lineOf, rel, ts, visit } from '../lib/core.mjs';

const TEST_FILE = /\.(test|spec)([.-][\w.-]*)?\.tsx?$/;

const isTest = (file) => TEST_FILE.test(file);

const hasProp = (config, prop) =>
  config.properties.some(
    (p) =>
      (ts.isPropertyAssignment(p) || ts.isShorthandPropertyAssignment(p) || ts.isMethodDeclaration(p)) &&
      p.name?.getText() === prop,
  );

const hasSpread = (config) => config.properties.some((p) => ts.isSpreadAssignment(p));

const calleeName = (call) => {
  const callee = call.expression;

  if (ts.isIdentifier(callee)) return callee.text;

  if (ts.isPropertyAccessExpression(callee)) return callee.name.text;

  return '';
};

export const formWithoutSchema = {
  id: 'form-without-schema',
  doc: 'frontend-architecture skill: a react-hook-form `useForm` validates through `resolver: zodResolver(schema)`.',
  why: 'A form with no schema submits whatever was typed: required, format and range checks end up hand-written in the submit handler, or nowhere, and the payload type is a cast rather than a parse.',
  check(files) {
    const out = [];

    for (const f of files) {
      if (isTest(f)) continue;
      const src = ast(f);

      visit(src, (node) => {
        if (!ts.isCallExpression(node) || calleeName(node) !== 'useForm') return;
        const [config] = node.arguments;

        if (config && !ts.isObjectLiteralExpression(config)) return;

        if (config && (hasSpread(config) || hasProp(config, 'resolver'))) return;

        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart()),
          message: 'useForm() has no resolver: declare a zod schema for the values and pass `resolver: zodResolver(schema)`',
        });
      });
    }

    return out;
  },
};

/** The controls whose change handler writes a field value. */
const FORM_CONTROL =
  /^(input|textarea|select)$|(Input|Textarea|Dropdown|Combobox|Select|Checkbox|Switch|RadioGroup|Selector|Picker|Field|Upload|ChoiceCard|Editor)$/;

/** Register filters and searches are view state, not a form. */
const VIEW_CONTROL = /^(Filter|Search|TableFilter|PageSearch)/;

const FIELD_EVENT = /^on(Change|ValueChange|CheckedChange|ValuesChange|Select|Input)$/;

/** State that steers the screen rather than holding an answer. */
const VIEW_STATE =
  /^(search|query|filter|page|pageSize|sort|ordering|tab|open|step|view|expanded|active|show|hover|focus|mode|cursor|dialog|confirm)/i;

/** Form bookkeeping, which useForm replaces but which is not itself an answer. */
const META_STATE = /(error|problem|dirty|touched|blurred|pending|saving|submitting|busy|loading|attempted)/i;

const SUBMIT_CALL = new Set(['mutate', 'mutateAsync', 'run', 'handleSubmit']);

/** A submit handed up to the parent: `onSubmit(body)`, `onHandover(body)`; a controlled editor's `onChange` is not one. */
const SUBMIT_PROP = /^on[A-Z]\w*$/;

const NOT_SUBMIT_PROP = /Change$|^on(Open|Close|Cancel|Dismiss|Toggle|Select|Hover|Focus|Blur|Remove|Back)/;

const isComponentBody = (node) =>
  (ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node)) &&
  node.body &&
  ts.isBlock(node.body);

/** `const [value, setValue] = useState(...)` declared directly in this function. */
function stateSetters(fn) {
  const setters = new Map();

  for (const statement of fn.body.statements) {
    if (!ts.isVariableStatement(statement)) continue;

    for (const decl of statement.declarationList.declarations) {
      if (!ts.isArrayBindingPattern(decl.name) || !decl.initializer || !ts.isCallExpression(decl.initializer)) continue;

      if (calleeName(decl.initializer) !== 'useState') continue;
      const [value, setter] = decl.name.elements;

      if (!value || !setter || !ts.isBindingElement(value) || !ts.isBindingElement(setter)) continue;

      if (!ts.isIdentifier(value.name) || !ts.isIdentifier(setter.name)) continue;
      setters.set(setter.name.text, value.name.text);
    }
  }

  return setters;
}

/** Local helpers declared in this function (`const update = (key, value) => setForm(...)`), by name. */
function localHelpers(fn) {
  const helpers = new Map();

  for (const statement of fn.body.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name) helpers.set(statement.name.text, statement);

    if (!ts.isVariableStatement(statement)) continue;

    for (const decl of statement.declarationList.declarations) {
      if (!ts.isIdentifier(decl.name) || !decl.initializer) continue;

      if (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer)) {
        helpers.set(decl.name.text, decl.initializer);
      }
    }
  }

  return helpers;
}

/** The object literal an updater writes: `set({...prev, a})` or `set((prev) => ({...prev, a}))`. */
function writtenObject(arg) {
  if (!arg) return null;
  let node = arg;

  if (ts.isArrowFunction(node) || ts.isFunctionExpression(node)) {
    node = node.body;

    while (node && ts.isParenthesizedExpression(node)) node = node.expression;
  }

  return node && ts.isObjectLiteralExpression(node) && hasSpread(node) ? node : null;
}

/** The field keys a handler writes: `title` for `setTitle(...)`, `form.title` for `setForm({...form, title})`. */
function fieldsWritten(expr, setters, helpers, seenHelpers = new Set()) {
  const keys = new Set();

  if (ts.isIdentifier(expr) && setters.has(expr.text)) {
    keys.add(setters.get(expr.text));

    return keys;
  }

  visit(expr, (node) => {
    if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression)) return;
    const name = node.expression.text;

    if (setters.has(name)) {
      const state = setters.get(name);
      const object = writtenObject(node.arguments[0]);

      if (!object) {
        keys.add(state);

        return;
      }

      for (const p of object.properties) {
        if (ts.isSpreadAssignment(p)) continue;
        const key = p.name && !ts.isComputedPropertyName(p.name) ? p.name.getText() : null;

        keys.add(key ? `${state}.${key}` : `${state}.*`);
      }

      return;
    }

    const helper = helpers.get(name);

    if (!helper || seenHelpers.has(name)) return;
    seenHelpers.add(name);
    const [first] = node.arguments;
    const written = fieldsWritten(helper.body, setters, helpers, seenHelpers);

    if (!written.size) return;

    // `update('title', value)` writes one field per literal key.
    if (first && ts.isStringLiteralLike(first)) keys.add(`${name}:${first.text}`);
    else for (const key of written) keys.add(key);
  });

  return keys;
}

export const formStateInUseState = {
  id: 'form-state-in-usestate',
  doc: 'frontend-architecture skill: form values live in one react-hook-form `useForm` with a zod resolver, never in a `useState` per field.',
  why: 'Per-field useState scatters one form across several hooks, validation is hand-written in the submit handler, and a stepped form loses its answers when a step unmounts.',
  check(files) {
    const out = [];

    for (const f of files) {
      if (!f.endsWith('.tsx') || isTest(f)) continue;
      const src = ast(f);

      visit(src, (fn) => {
        if (!isComponentBody(fn)) return;
        const setters = stateSetters(fn);

        for (const [setter, state] of setters) {
          if (VIEW_STATE.test(state) || META_STATE.test(state)) setters.delete(setter);
        }

        if (setters.size === 0) return;
        const helpers = localHelpers(fn);
        const fields = new Set();
        let submits = false;

        const walk = (node) => {
          // A nested component is judged on its own.
          if (node !== fn && ts.isFunctionDeclaration(node) && /^[A-Z]/.test(node.name?.text ?? '')) return;

          if (ts.isCallExpression(node) && SUBMIT_CALL.has(calleeName(node)) && ts.isPropertyAccessExpression(node.expression)) {
            submits = true;
          }

          if (
            ts.isCallExpression(node) &&
            ts.isIdentifier(node.expression) &&
            SUBMIT_PROP.test(calleeName(node)) &&
            !NOT_SUBMIT_PROP.test(calleeName(node)) &&
            node.arguments.length > 0
          )
            submits = true;

          if (ts.isJsxAttribute(node) && node.name.getText() === 'onSubmit') submits = true;

          if (ts.isJsxAttribute(node) && FIELD_EVENT.test(node.name.getText()) && node.initializer) {
            const element = node.parent.parent;
            const tag = jsxName(element);

            if (FORM_CONTROL.test(tag) && !VIEW_CONTROL.test(tag)) {
              const expr = ts.isJsxExpression(node.initializer) ? node.initializer.expression : null;

              if (expr) for (const key of fieldsWritten(expr, setters, helpers)) fields.add(key);
            }
          }

          node.forEachChild(walk);
        };

        fn.body.forEachChild(walk);

        if (!submits || fields.size < 2) return;
        const list = [...fields].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

        out.push({
          file: rel(f),
          line: lineOf(src, fn.getStart()),
          message: `${list.length} form fields held in useState and written from onChange (${list.slice(0, 6).join(', ')}${list.length > 6 ? ', ...' : ''}): move them into one useForm with a zod resolver`,
        });
      });
    }

    return out;
  },
};

const FACTORY = /^(GET|POST|PATCH|PUT)$/;

/** A response with no body to parse: nothing for a schema to check. */
const NO_BODY = /^(void|never|undefined|null|Blob|ArrayBuffer|unknown)$/;

export const endpointWithoutResponseSchema = {
  id: 'endpoint-without-response-schema',
  severity: 'warn',
  doc: 'api-integration skill: an endpoint declares `schema`, the zod schema its response is parsed with, so a contract break renders the error state instead of wrong data.',
  why: 'A response trusted as its declared TypeScript type is a cast: a renamed or missing field reaches the screen as undefined, and the reader sees a wrong number rather than a failure.',
  check(files) {
    const out = [];

    for (const f of files) {
      if (isTest(f)) continue;
      const src = ast(f);

      visit(src, (node) => {
        if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression)) return;
        const name = node.expression.text;

        if (!FACTORY.test(name)) return;
        const [config] = node.arguments;

        if (!config || !ts.isObjectLiteralExpression(config)) return;

        if (hasSpread(config) || hasProp(config, 'schema')) return;
        const response = node.typeArguments?.[0]?.getText().trim();

        if (response && NO_BODY.test(response)) return;

        out.push({
          file: rel(f),
          line: lineOf(src, node.getStart()),
          message: `${name}<${response ?? '?'}>() has no response schema: add \`schema\`, a zod schema typed as the response`,
        });
      });
    }

    return out;
  },
};

const isExported = (node) => node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false;

const schemaFor = (typeName) => `${typeName[0].toLowerCase()}${typeName.slice(1)}Schema`;

export const responseTypeBesideSchema = {
  id: 'response-type-beside-schema',
  doc: 'api-integration skill: a response type is derived from its zod schema, `export type Risk = z.infer<typeof riskSchema>`, never declared a second time by hand.',
  why: 'A hand-written interface beside the schema is a second declaration of one contract: the two drift, and the screen trusts whichever one the import happened to name.',
  check(files) {
    const schemasByDir = new Map();
    const candidates = [];

    for (const f of files) {
      if (isTest(f) || !/\.tsx?$/.test(f)) continue;
      const src = ast(f);
      const dir = f.slice(0, f.lastIndexOf('/'));

      if (!schemasByDir.has(dir)) schemasByDir.set(dir, new Set());

      for (const statement of src.statements) {
        if (ts.isVariableStatement(statement) && isExported(statement)) {
          for (const decl of statement.declarationList.declarations) {
            if (ts.isIdentifier(decl.name) && decl.name.text.endsWith('Schema')) schemasByDir.get(dir).add(decl.name.text);
          }
        }

        const declared = ts.isInterfaceDeclaration(statement) || ts.isTypeAliasDeclaration(statement);

        if (!declared || !isExported(statement)) continue;

        const name = statement.name.text;

        if (ts.isTypeAliasDeclaration(statement) && statement.type.getText().includes(`typeof ${schemaFor(name)}`)) continue;
        candidates.push({ file: f, dir, src, node: statement, name });
      }
    }

    return candidates.flatMap(({ file, dir, src, node, name }) =>
      schemasByDir.get(dir)?.has(schemaFor(name))
        ? [
            {
              file: rel(file),
              line: lineOf(src, node.getStart()),
              message: `\`${name}\` is declared by hand beside \`${schemaFor(name)}\`: replace it with \`export type ${name} = z.infer<typeof ${schemaFor(name)}>\``,
            },
          ]
        : [],
    );
  },
};

export default [formWithoutSchema, formStateInUseState, endpointWithoutResponseSchema, responseTypeBesideSchema];
