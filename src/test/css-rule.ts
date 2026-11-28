/**
 * The declarations of the loaded style rule whose selector list holds `selector`, read from the stylesheets the
 * test imported. For rules jsdom cannot resolve reliably through `getComputedStyle`: its selector engine is shared
 * between test files in a worker, so a `:has()` match can change with the order the files run in.
 */
export function cssRule(selector: string): CSSStyleDeclaration {
  const pending: CSSRule[] = Array.from(document.styleSheets).flatMap((sheet) => Array.from(sheet.cssRules));

  while (pending.length > 0) {
    const rule = pending.shift();

    if (rule instanceof CSSStyleRule && rule.selectorText.split(",").some((part) => part.trim() === selector)) {
      return rule.style;
    }

    if (rule && "cssRules" in rule && rule.cssRules instanceof CSSRuleList) pending.push(...Array.from(rule.cssRules));
  }

  throw new Error(`No loaded style rule matches ${selector}.`);
}
