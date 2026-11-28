import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import { groupedFormFields } from "./rules/form-card-rules.mjs";

const root = fs.mkdtempSync(path.join(os.tmpdir(), "nova-form-card-"));

let index = 0;

after(() => fs.rmSync(root, { recursive: true, force: true }));

function check(body) {
  const file = path.join(root, `Step-${index++}.tsx`);
  fs.writeFileSync(
    file,
    `export const S = () => <FormScreen>${body}</FormScreen>;`,
  );
  process.argv.push("--full");

  try {
    return groupedFormFields.check([file]);
  } finally {
    process.argv.pop();
  }
}

test("rejects a standalone short control card", () => {
  for (const control of [
    "Input",
    "Dropdown",
    "Combobox",
    "RadioGroup",
    "DateSelector",
  ])
    assert.equal(check(`<Card><Field><${control} /></Field></Card>`).length, 1);
});

test("allows a narrative card and a read-only card", () => {
  assert.equal(check("<Card><Field><Textarea /></Field></Card>").length, 0);
  assert.equal(check("<Card><DetailRows /></Card>").length, 0);
});

test("requires paired short controls to have responsive columns", () => {
  assert.equal(check("<Card><Input /><Combobox /></Card>").length, 1);
  assert.equal(
    check(
      '<Card><div className="grid grid-cols-1 md:grid-cols-2"><Input /><Combobox /></div></Card>',
    ).length,
    0,
  );
});

test("allows shared question rendering and full-width narratives", () => {
  assert.equal(check("<FormScreenCard questions={questions} />").length, 0);
  assert.equal(
    check(
      '<Card><div className="grid grid-cols-1 md:grid-cols-2"><Input /><Dropdown /><Textarea className="md:col-span-2" /></div></Card>',
    ).length,
    0,
  );
});
