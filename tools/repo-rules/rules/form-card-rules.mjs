import { isEl } from "../lib/components.mjs";
import {
  ast,
  attrText,
  getAttr,
  jsxName,
  lineOf,
  rel,
  visit,
} from "../lib/core.mjs";
import { touched } from "./field-fit-rules.mjs";

const SHORT_CONTROLS = new Set([
  "Input",
  "Dropdown",
  "Combobox",
  "DateSelector",
  "RadioGroup",
]);

const PAIRED_CONTROLS = new Set(["Input", "Dropdown", "Combobox"]);

export const groupedFormFields = {
  id: "grouped-form-fields",
  doc: "Short controls share a card. Pair text inputs and selectors on desktop; stack on mobile. Textareas may occupy their own card.",
  why: "A card per short control creates unnecessary surfaces and forces a long vertical form.",
  check(files) {
    const out = [];

    for (const file of files.filter(
      (name) => name.endsWith(".tsx") && !/\.(test|spec)\.tsx$/.test(name),
    )) {
      const src = ast(file);
      visit(src, (card) => {
        if (!isEl(card) || !["Card", "FormScreenCard"].includes(jsxName(card)))
          return;

        // Register filters and chart selectors do not constitute an intake form.
        if (jsxName(card) === "Card" && !src.text.includes("<FormScreen"))
          return;

        if (getAttr(card, "questions")) return;
        const controls = [];
        let narrative = false;
        let columns = false;
        visit(card, (node) => {
          if (!isEl(node)) return;
          const name = jsxName(node);

          if (SHORT_CONTROLS.has(name)) controls.push(name);

          if (name === "Textarea") narrative = true;
          const classes = attrText(getAttr(node, "className")) ?? "";

          if (/\b(?:sm|md|lg):grid-cols-2\b/.test(classes)) columns = true;
        });
        const line = lineOf(src, card.getStart(src));

        if (!touched(file, line, lineOf(src, card.getEnd()))) return;

        const message =
          controls.length === 1 && !narrative
            ? "one short control has its own card: group related controls in the same card"
            : controls.filter((name) => PAIRED_CONTROLS.has(name)).length >=
                  2 && !columns
              ? "pair text inputs and selectors in a responsive two-column grid inside the shared card"
              : null;

        if (message) out.push({ file: rel(file), line, message });
      });
    }

    return out;
  },
};

export default [groupedFormFields];
