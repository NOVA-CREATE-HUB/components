// Forms keep their values in React Hook Form and validate them with a zod schema, on the client
// as well as on the server. Field messages are the schema's own, written in the corporate register.
// Manuel, 2026-10-14: no exceptions.
import { ast, lineOf, rel, ts, visit } from '../lib/core.mjs';

import { PATTERNS } from './copy-register-rules.mjs';

/** Names that mean the file's form state lives in React Hook Form, directly or through the kit. */
const RHF_EVIDENCE = new Set([
  'useForm',
  'useFormContext',
  'useController',
  'Controller',
  'UseFormReturn',
  'FormProvider',
  'useRecordForm',
  'RecordFormState',
  'RecordForm',
  'useReasonForm',
]);

/**
 * A form surface: a native or library form element, or the library's labelled field control.
 * An `onSubmit` handed to another form component is not one: that component holds the state.
 */
function formSurfaceLine(source) {
  let line = null;

  visit(source, (node) => {
    if (line !== null) return;

    if ((ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) && /^(form|Form|FieldControl)$/.test(node.tagName.getText())) {
      line = lineOf(source, node.getStart());
    }
  });

  return line;
}

function usesReactHookForm(source) {
  let found = false;

  visit(source, (node) => {
    if (!found && ts.isIdentifier(node) && RHF_EVIDENCE.has(node.text)) found = true;
  });

  return found;
}

const isSource = (file) => file.endsWith('.tsx') && !/\.(test|spec|stories)\./.test(file);

export const formsUseReactHookForm = {
  id: 'forms-use-react-hook-form',
  doc: 'NOVA CREATE HUB Kit: every form keeps its values in React Hook Form (directly, or through the kit `useRecordForm`).',
  why: 'Hand-rolled useState forms each invent their own validation, touched state and error copy, and drift from what the server checks. React Hook Form with a zod schema is the one way a form holds and validates its values.',
  check(files) {
    const out = [];

    for (const file of files) {
      if (!isSource(file)) continue;
      const source = ast(file);
      const line = formSurfaceLine(source);

      if (line === null || usesReactHookForm(source)) continue;
      out.push({
        file: rel(file),
        line,
        message: 'this form holds its values outside React Hook Form; use useForm with a zodResolver, or the kit useRecordForm',
      });
    }

    return out;
  },
};

/** The options object passed to a `useForm(...)` call, if any. */
function useFormCalls(source) {
  const calls = [];

  visit(source, (node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'useForm') {
      calls.push(node);
    }
  });

  return calls;
}

function hasResolver(call) {
  const options = call.arguments[0];

  return (
    options !== undefined &&
    ts.isObjectLiteralExpression(options) &&
    options.properties.some((property) => property.name?.getText() === 'resolver')
  );
}

export const formsValidateWithSchema = {
  id: 'forms-validate-with-schema',
  doc: 'NOVA CREATE HUB Kit: every useForm call validates with a schema resolver (zodResolver).',
  why: 'A form without a schema only checks what each field happens to remember to check. The zod schema states every rule once, gives every message, and mirrors what the server validates again.',
  check(files) {
    const out = [];

    for (const file of files) {
      if (!/\.tsx?$/.test(file) || /\.(test|spec|stories)\./.test(file)) continue;
      const source = ast(file);

      for (const call of useFormCalls(source)) {
        if (hasResolver(call)) continue;
        out.push({
          file: rel(file),
          line: lineOf(source, call.getStart()),
          message: 'useForm without a resolver; validate with a zod schema through zodResolver',
        });
      }
    }

    return out;
  },
};

/** Zod checks whose string argument, or `{ message | error }` option, is the message the reader sees. */
// String methods such as `includes` are left out: their string argument is data, not a message.
const ZOD_CHECKS = new Set(['min', 'max', 'length', 'email', 'url', 'regex', 'nonempty', 'refine', 'int', 'positive', 'nonnegative', 'gte', 'lte', 'gt', 'lt']);

/** Validation messages name the field and the fix; they never plead or speak to a person. */
const VALIDATION_ONLY = [
  { re: /\bplease\b/i, say: () => 'validation message says "please"; state the requirement, such as "Title is required."' },
  { re: /\b(you|your)\b/i, say: (word) => `validation message addresses a person ("${word}"); name the field, such as "Enter a valid email address."` },
];

function stringOf(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;

  if (ts.isTemplateExpression(node)) return node.head.text + node.templateSpans.map((span) => `{}${span.literal.text}`).join('');

  return null;
}

/** The message literals in a call's arguments: a bare string, or a `message`/`error` property. */
function messagesIn(call) {
  const found = [];

  for (const argument of call.arguments) {
    const direct = stringOf(argument);

    if (direct !== null) found.push(argument);

    if (!ts.isObjectLiteralExpression(argument)) continue;

    for (const property of argument.properties) {
      if (ts.isPropertyAssignment(property) && /^(message|error)$/.test(property.name.getText()) && stringOf(property.initializer) !== null) {
        found.push(property.initializer);
      }
    }
  }

  return found;
}

function isValidationCall(node) {
  if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return false;
  const method = node.expression.name.text;

  // `setError('field', { message })` from React Hook Form is a field message as well.
  return ZOD_CHECKS.has(method) || method === 'setError' || method === 'addIssue';
}

export const validationMessageRegister = {
  id: 'validation-message-register',
  doc: 'NOVA CREATE HUB Kit and org `copy-audit` skill: field validation messages are plain, professional and impersonal.',
  why: 'Readers are legal and compliance staff. A field message names the field and what it needs ("Title is required.", "Enter a valid email address."); it never pleads, chats or speaks to the person.',
  check(files) {
    const out = [];

    for (const file of files) {
      if (!/\.tsx?$/.test(file) || /\.(test|spec|stories)\./.test(file)) continue;
      const source = ast(file);

      visit(source, (node) => {
        if (!isValidationCall(node)) return;

        for (const literal of messagesIn(node)) {
          const text = stringOf(literal);

          if (!text || !/[A-Za-z]{2}/.test(text)) continue;

          for (const { re, say } of [...VALIDATION_ONLY, ...PATTERNS]) {
            const match = re.exec(text);

            if (!match) continue;
            out.push({ file: rel(file), line: lineOf(source, literal.getStart()), message: say(match[0]), snippet: text.slice(0, 120) });
            break;
          }
        }
      });
    }

    return out;
  },
};

export default [formsUseReactHookForm, formsValidateWithSchema, validationMessageRegister];
