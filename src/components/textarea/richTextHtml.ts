/** The tags `Textarea richText` writes; everything else is unwrapped to its text. */
const KEPT = new Set(["P", "H2", "H3", "STRONG", "EM", "U", "UL", "OL", "LI", "BR"]);

/** Pasted or older markup mapped onto the kept tags. */
const RENAMED = new Map([
  ["B", "STRONG"],
  ["I", "EM"],
  ["H1", "H2"],
  ["H4", "H3"],
  ["H5", "H3"],
  ["H6", "H3"],
  ["DIV", "P"],
]);

/** Elements whose content is never text the reader wrote. */
const DROPPED = new Set(["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED", "TEMPLATE", "NOSCRIPT", "SVG", "MATH"]);

function clean(node: Node, into: Node, doc: Document): void {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.TEXT_NODE) {
      into.appendChild(doc.createTextNode(child.textContent ?? ""));
      continue;
    }

    if (!(child instanceof Element)) continue;
    const tag = child.tagName.toUpperCase();

    if (DROPPED.has(tag)) continue;
    const kept = RENAMED.get(tag) ?? tag;

    if (!KEPT.has(kept)) {
      clean(child, into, doc);
      continue;
    }

    const element = doc.createElement(kept.toLowerCase());
    clean(child, element, doc);
    into.appendChild(element);
  }
}

/**
 * The HTML reduced to paragraphs, two heading levels, bold, italic, underline and lists, with every
 * attribute removed, so it is safe to render. Returns `""` where no DOM parser exists (server rendering).
 */
export function sanitizeRichText(html: string): string {
  if (!html || typeof DOMParser === "undefined") return "";
  const source = new DOMParser().parseFromString(html, "text/html");
  const target = document.implementation.createHTMLDocument("");
  clean(source.body, target.body, target);

  return target.body.innerHTML;
}

/** True when the HTML holds no words, as an editor with only an empty paragraph or a non-breaking space does. */
export function isEmptyRichText(html: string): boolean {
  if (!html) return true;

  if (typeof DOMParser === "undefined") return html.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").trim() === "";

  return (new DOMParser().parseFromString(sanitizeRichText(html), "text/html").body.textContent ?? "").trim() === "";
}
