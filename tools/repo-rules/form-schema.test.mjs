import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import {
  endpointWithoutResponseSchema,
  formStateInUseState,
  formWithoutSchema,
  responseTypeBesideSchema,
} from './rules/form-schema-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-form-schema-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(source, ext = '.tsx') {
  const file = path.join(root, `Case${index++}${ext}`);

  fs.writeFileSync(file, source);

  return file;
}

const run = (rule, source, ext) => rule.check([fixture(source, ext)]);

// ---- form-without-schema ------------------------------------------------------------------------

test('flags useForm with no resolver', () => {
  assert.equal(run(formWithoutSchema, 'const form = useForm<V>({ defaultValues: initial });').length, 1);
});

test('flags useForm with no options at all', () => {
  assert.equal(run(formWithoutSchema, 'const form = useForm();').length, 1);
});

test('accepts useForm with a zod resolver', () => {
  assert.equal(
    run(formWithoutSchema, 'const form = useForm<V>({ defaultValues: initial, resolver: zodResolver(schema) });').length,
    0,
  );
});

test('accepts a shorthand resolver and leaves spread options alone', () => {
  assert.equal(run(formWithoutSchema, 'const form = useForm({ resolver });').length, 0);
  assert.equal(run(formWithoutSchema, 'const form = useForm({ ...options });').length, 0);
});

test('ignores useFormContext and test files', () => {
  assert.equal(run(formWithoutSchema, 'const form = useFormContext();').length, 0);
  assert.equal(run(formWithoutSchema, 'const form = useForm();', '.test.tsx').length, 0);
});

// ---- form-state-in-usestate ---------------------------------------------------------------------

const component = (body, jsx) => `
export function Dialog() {
  const save = useMutationEndpoint(endpoint);
  ${body}
  return <Popup onConfirm={() => save.mutate({})}>${jsx}</Popup>;
}`;

test('flags two field values in useState written from onChange in a submitting component', () => {
  const findings = run(
    formStateInUseState,
    component(
      "const [title, setTitle] = useState(''); const [owner, setOwner] = useState('');",
      '<Input onChange={(e) => setTitle(e.target.value)} /><Combobox onValueChange={setOwner} />',
    ),
  );

  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /owner, title/);
});

test('counts the keys of one object state written by spread', () => {
  const findings = run(
    formStateInUseState,
    component(
      'const [draft, setDraft] = useState(empty);',
      '<Input onChange={(e) => setDraft({ ...draft, title: e.target.value })} /><Textarea onChange={(e) => setDraft((p) => ({ ...p, body: e.target.value }))} />',
    ),
  );

  assert.equal(findings.length, 1);
  assert.match(findings[0].message, /draft\.body, draft\.title/);
});

test('follows a local helper and counts each literal key', () => {
  const findings = run(
    formStateInUseState,
    component(
      'const [draft, setDraft] = useState(empty); const set = (key, value) => setDraft((p) => ({ ...p, [key]: value }));',
      "<Input onChange={(e) => set('title', e.target.value)} /><Input onChange={(e) => set('owner', e.target.value)} />",
    ),
  );

  assert.equal(findings.length, 1);
});

test('counts a submit handed up to the parent through an onSubmit prop', () => {
  const findings = run(
    formStateInUseState,
    `export function Screen({ onSubmit }) {
      const [name, setName] = useState(''); const [unit, setUnit] = useState('');
      return <><Input onChange={(e) => setName(e.target.value)} /><Input onChange={(e) => setUnit(e.target.value)} /><Button onClick={() => onSubmit({ name, unit })} /></>;
    }`,
  );

  assert.equal(findings.length, 1);
});

test('counts any on-prop that hands a body up, but not a controlled editor onChange', () => {
  const form = (call) => `export function Dialog({ onHandover, onChange }) {
      const [category, setCategory] = useState(''); const [summary, setSummary] = useState('');
      return <><Dropdown onValueChange={setCategory} /><Textarea onChange={(e) => setSummary(e.target.value)} /><Button onClick={() => ${call}({ category, summary })} /></>;
    }`;

  assert.equal(run(formStateInUseState, form('onHandover')).length, 1);
  assert.equal(run(formStateInUseState, form('onChange')).length, 0);
});

test('leaves a single field alone', () => {
  assert.equal(
    run(formStateInUseState, component("const [reason, setReason] = useState('');", '<Textarea onChange={(e) => setReason(e.target.value)} />')).length,
    0,
  );
});

test('leaves register filters alone: they do not submit', () => {
  assert.equal(
    run(
      formStateInUseState,
      `export function Register() {
        const [search, setSearch] = useState(''); const [status, setStatus] = useState(null); const [owner, setOwner] = useState(null);
        return <><Input onChange={(e) => setSearch(e.target.value)} /><Dropdown onValueChange={setStatus} /><Combobox onValueChange={setOwner} /></>;
      }`,
    ).length,
    0,
  );
});

test('ignores view and bookkeeping state', () => {
  assert.equal(
    run(
      formStateInUseState,
      component(
        "const [tab, setTab] = useState('a'); const [error, setError] = useState(''); const [note, setNote] = useState('');",
        '<Tabs onValueChange={setTab} /><Input onChange={(e) => { setNote(e.target.value); setError(\'\'); }} />',
      ),
    ).length,
    0,
  );
});

test('judges a nested component on its own', () => {
  const findings = run(
    formStateInUseState,
    `export function Page() {
      const [a, setA] = useState('');
      function Inner() { const [b, setB] = useState(''); return <Input onChange={(e) => setB(e.target.value)} />; }
      return <form onSubmit={submit}><Input onChange={(e) => setA(e.target.value)} /><Inner /></form>;
    }`,
  );

  assert.equal(findings.length, 0);
});

test('ignores a .ts file and a test file', () => {
  const source = component(
    "const [title, setTitle] = useState(''); const [owner, setOwner] = useState('');",
    '<Input onChange={(e) => setTitle(e.target.value)} /><Combobox onValueChange={setOwner} />',
  );

  assert.equal(run(formStateInUseState, source, '.test.tsx').length, 0);
});

// ---- endpoint-without-response-schema -----------------------------------------------------------

test('flags an endpoint with no response schema', () => {
  assert.equal(run(endpointWithoutResponseSchema, "export const e = GET<Risk>({ path: '/risk/', queryKey: ['risk'] });", '.ts').length, 1);
  assert.equal(run(endpointWithoutResponseSchema, "export const e = POST<Risk, Body>({ path: '/risk/' });", '.ts').length, 1);
});

test('accepts an endpoint that declares its schema', () => {
  assert.equal(
    run(endpointWithoutResponseSchema, "export const e = GET<Risk>({ path: '/risk/', queryKey: ['risk'], schema: riskSchema });", '.ts').length,
    0,
  );
});

test('skips DELETE and responses with no body', () => {
  assert.equal(run(endpointWithoutResponseSchema, "export const e = DELETE({ path: '/risk/1/' });", '.ts').length, 0);
  assert.equal(run(endpointWithoutResponseSchema, "export const e = POST<void, Body>({ path: '/risk/' });", '.ts').length, 0);
  assert.equal(run(endpointWithoutResponseSchema, "export const e = GET<Blob>({ path: '/export/' });", '.ts').length, 0);
});

test('is advisory', () => {
  assert.equal(endpointWithoutResponseSchema.severity, 'warn');
});

// ---- response-type-beside-schema ----------------------------------------------------------------

const SCHEMA = "export const riskSchema = z.looseObject({ id: z.number() });\n";

test('flags an interface or a union written by hand beside its schema', () => {
  assert.equal(run(responseTypeBesideSchema, `${SCHEMA}export interface Risk { id: number }`, '.ts').length, 1);
  assert.equal(
    run(
      responseTypeBesideSchema,
      "export const riskStatusSchema = z.enum(['open']);\nexport type RiskStatus = 'open';",
      '.ts',
    ).length,
    1,
  );
});

test('accepts a type derived from its schema, and types with no schema', () => {
  assert.equal(run(responseTypeBesideSchema, `${SCHEMA}export type Risk = z.infer<typeof riskSchema>;`, '.ts').length, 0);
  assert.equal(run(responseTypeBesideSchema, `${SCHEMA}export interface RiskWrite { title: string }`, '.ts').length, 0);
});

test('matches a schema declared in a sibling file of the same folder', () => {
  const dir = fs.mkdtempSync(path.join(root, 'api-'));
  const schemas = path.join(dir, 'risk-schemas.ts');
  const endpoints = path.join(dir, 'risk-endpoints.ts');

  fs.writeFileSync(schemas, SCHEMA);
  fs.writeFileSync(endpoints, 'export interface Risk { id: number }');

  const found = responseTypeBesideSchema.check([schemas, endpoints]);

  assert.equal(found.length, 1);
  assert.match(found[0].message, /z\.infer<typeof riskSchema>/);
});
