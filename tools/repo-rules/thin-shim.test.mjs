import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';

import { noThinShim } from './rules/shim-rules.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nova-thin-shim-'));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function fixture(name, source) {
  const dir = path.join(root, `case-${index++}`);
  fs.mkdirSync(dir);
  const file = path.join(dir, name);
  fs.writeFileSync(file, source);

  return file;
}

const found = (name, source) => noThinShim.check([fixture(name, source)]);

test('flags a file that only re-exports', () => {
  assert.equal(found('RemoveButton.tsx', "export { RemoveButton } from '@nova-create-hub/components';").length, 1);
  assert.equal(found('types.ts', "export * from './other';\nexport type { A } from '../a';").length, 1);
  assert.equal(found('a.ts', "import { B } from './b';\nexport { B };").length, 1);
  assert.equal(found('a.ts', "import B from './b';\nexport default B;").length, 1);
  assert.equal(found('a.ts', "import * as ns from './b';\nexport const X = ns.X;").length, 1);
});

test('allows a file with real code and an empty file', () => {
  assert.equal(found('a.ts', "import { b } from './b';\nexport const c = b + 1;").length, 0);
  assert.equal(found('a.ts', "import { b } from './b';\nexport { b };\nexport const c = 1;").length, 0);
  assert.equal(found('a.ts', "import './side-effect';").length, 0);
  assert.equal(found('a.ts', '').length, 0);
});

test('allows an index barrel of its own folder and flags one that reaches out', () => {
  assert.equal(found('index.ts', "export * from './a';\nexport { b } from './b/b';").length, 0);
  assert.equal(found('index.ts', "export * from './a';\nexport { Button } from '@nova-create-hub/components';").length, 1);
  assert.equal(found('index.ts', "export * from '../a';").length, 1);
});

test('flags a component that only forwards its props to an import', () => {
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = (props) => <Button {...props} />;").length, 1);
  assert.equal(
    found('A.tsx', "import { Button } from 'lib';\nexport function A(props) { return <Button {...props}>{props.children}</Button>; }").length,
    1,
  );
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = ({ label, onClick }) => <Button label={label} onClick={onClick} />;").length, 1);
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = ({ label, ...rest }) => <Button label={label} {...rest} />;").length, 1);
});

test('flags a function that only calls one import with its own arguments', () => {
  assert.equal(found('a.ts', "import { load } from './load';\nexport const get = (id, mode) => load(id, mode);").length, 1);
  assert.equal(found('a.ts', "import * as api from './api';\nexport function get(id) { return api.get(id); }").length, 1);
});

test('allows a wrapper that adds anything', () => {
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = (props) => <Button {...props} size=\"sm\" />;").length, 0);
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = (props) => <Button {...props} label={props.label.trim()} />;").length, 0);
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = (props) => <Button {...props}><b /></Button>;").length, 0);
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nconst Local = () => null;\nexport const A = (props) => <Local {...props} />;").length, 0);
  assert.equal(found('a.ts', "import { load } from './load';\nexport const get = (id, mode) => load(mode, id);").length, 0);
  assert.equal(found('a.ts', "import { load } from './load';\nexport const get = (id) => load(id, true);").length, 0);
  assert.equal(found('a.ts', "import { load } from './load';\nexport const get = (id) => { log(id); return load(id); };").length, 0);
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = ({ label }) => <Button label={label} extra />;").length, 0);
});

test('allows an accessor with nothing to forward', () => {
  assert.equal(found('a.ts', "import { store } from './store';\nexport const token = () => store.getToken();").length, 0);
  assert.equal(found('A.tsx', "import { Button } from 'lib';\nexport const A = () => <Button />;").length, 0);
});

test('allows an inline callback that wraps an import', () => {
  assert.equal(found('a.ts', "import { message } from './m';\nexport const x = { title: (error) => message(error) };").length, 0);
  assert.equal(found('a.ts', "import { message } from './m';\nexport const x = list.map((r) => message(r));").length, 0);
});

test('ignores test files', () => {
  assert.equal(found('a.test.ts', "export { b } from './b';").length, 0);
});
