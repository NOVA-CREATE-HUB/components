import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { formsUseReactHookForm, formsValidateWithSchema, validationMessageRegister } from './rules/form-state-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-form-state-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(name, source) {
  const dir = path.join(root, `case-${index++}`);
  fs.mkdirSync(dir);
  const file = path.join(dir, name);
  fs.writeFileSync(file, source);

  return file;
}

test('flags a form whose values live in useState', () => {
  const file = fixture('NewRisk.tsx', `
    import { useState } from 'react';
    export function NewRisk() {
      const [title, setTitle] = useState('');
      return <Field><FieldControl><Input value={title} onChange={(e) => setTitle(e.target.value)} /></FieldControl></Field>;
    }`);

  const found = formsUseReactHookForm.check([file]);
  assert.equal(found.length, 1);
  assert.match(found[0].message, /outside React Hook Form/);
  assert.equal(formsUseReactHookForm.check([fixture('Search.tsx', 'export const SearchBox = () => <form onSubmit={() => {}} />;')]).length, 1);
});

test('accepts React Hook Form directly, through a context, or through the kit', () => {
  const direct = fixture('A.tsx', `
    import { useForm } from 'react-hook-form';
    export function A() { const form = useForm({ resolver: zodResolver(schema) }); return <form onSubmit={form.handleSubmit(save)} />; }`);

  const nested = fixture('B.tsx', `
    import { useFormContext } from 'react-hook-form';
    export function B() { const { register } = useFormContext(); return <FieldControl><Input {...register('title')} /></FieldControl>; }`);

  const kit = fixture('C.tsx', `
    import { RecordForm, useRecordForm } from '@nova/kit/module';
    export function C() { const form = useRecordForm(FIELDS); return <RecordForm fields={FIELDS} form={form} />; }`);

  assert.equal(formsUseReactHookForm.check([direct, nested, kit]).length, 0);
  assert.equal(formsUseReactHookForm.check([fixture('Table.tsx', 'export const RecordsTable = () => <Table />;')]).length, 0);
});

test('requires a resolver on every useForm call', () => {
  assert.equal(formsValidateWithSchema.check([fixture('A.tsx', 'const f = useForm({ defaultValues: {} });')]).length, 1);
  assert.equal(formsValidateWithSchema.check([fixture('B.tsx', 'const f = useForm();')]).length, 1);
  assert.equal(formsValidateWithSchema.check([fixture('C.tsx', 'const f = useForm({ resolver: zodResolver(schema) });')]).length, 0);
});

test('holds zod and setError messages to the corporate register', () => {
  const check = (body) => validationMessageRegister.check([fixture('schema.ts', body)]);
  assert.equal(check("z.string().min(1, 'Please enter a title')").length, 1);
  assert.equal(check("z.string().email({ message: 'Your email is wrong!' })").length, 1);
  assert.equal(check("form.setError('title', { message: 'Oops, that title is taken' })").length, 1);
  assert.equal(check("z.string().min(1, 'Title is required.').max(200, { error: 'Title must be 200 characters or fewer.' })").length, 0);
  assert.equal(check("name.includes('you'); Math.min(1, 2)").length, 0);
});
