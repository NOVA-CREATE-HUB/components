// Turns a rendered docs article back into Markdown so a reader can copy the whole page
// as context for an AI model. It walks the DOM when the button is clicked: the example
// code is read from its Code tab even while that tab is hidden, and the live previews
// and the copy controls are left out.

const SKIPPED = "button, svg, script, style, noscript, .demo-docs__copy-status, .demo-docs__page-actions";

function collapse(text: string): string {
  return text.replace(/\s+/g, " ");
}

function wrap(mark: string, text: string): string {
  return text ? `${mark}${text}${mark}` : "";
}

function inlineChildren(node: Node): string {
  return Array.from(node.childNodes, inline).join("").trim();
}

function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return collapse(node.textContent ?? "");
  }

  if (!(node instanceof HTMLElement) || node.matches(SKIPPED) || node.hidden) {
    return "";
  }

  switch (node.tagName) {
    case "CODE":
      return `\`${node.textContent ?? ""}\``;
    case "STRONG":
    case "B":
      return wrap("**", inlineChildren(node));
    case "EM":
    case "I":
      return wrap("*", inlineChildren(node));
    case "A": {
      const label = inlineChildren(node);
      const href = node.getAttribute("href");

      return href && label ? `[${label}](${new URL(href, window.location.href).href})` : label;
    }

    case "BR":
      return "\n";
    default:
      return Array.from(node.childNodes, inline).join("");
  }
}

function dataLanguage(element: Element | null | undefined): string | undefined {
  return element instanceof HTMLElement ? element.dataset.language : undefined;
}

function languageOf(pre: Element | null, filename = ""): string {
  const declared = dataLanguage(pre?.querySelector("code")) ?? dataLanguage(pre);

  if (declared) {
    return declared;
  }

  if (filename === "terminal") {
    return "bash";
  }

  return filename.includes(".") ? filename.slice(filename.lastIndexOf(".") + 1) : "";
}

function fence(code: string, language: string): string {
  return `\`\`\`${language}\n${code.replace(/\n+$/, "")}\n\`\`\`\n\n`;
}

function exampleTabs(node: HTMLElement): string {
  const title = collapse(node.querySelector(".demo-docs__example-title")?.textContent ?? "").trim();
  const code = node.querySelector(".demo-docs__tab-panel--code pre");
  const heading = title ? `*${title}*\n\n` : "";

  return heading + fence(code?.textContent ?? "", languageOf(code, "example.tsx"));
}

function codeBlock(node: HTMLElement): string {
  const filename = collapse(node.querySelector(".demo-docs__code-filename")?.textContent ?? "").trim();
  const pre = node.querySelector("pre");

  return fence(pre?.textContent ?? "", languageOf(pre, filename));
}

function list(node: HTMLElement): string {
  const ordered = node.tagName === "OL";
  const items = Array.from(node.children).filter((child) => child.tagName === "LI");
  const lines = items.map((item, index) => `${ordered ? `${index + 1}.` : "-"} ${inlineChildren(item)}`);

  return `${lines.join("\n")}\n\n`;
}

function table(node: HTMLTableElement): string {
  const rows = Array.from(node.rows, (row) =>
    Array.from(row.cells, (cell) => inlineChildren(cell).replace(/\s*\n\s*/g, " ").replace(/\|/g, "\\|")),
  );

  if (rows.length === 0) {
    return "";
  }

  const [header, ...body] = rows;
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;

  return `${[line(header), line(header.map(() => "---")), ...body.map(line)].join("\n")}\n\n`;
}

function block(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = collapse(node.textContent ?? "").trim();

    return text ? `${text}\n\n` : "";
  }

  if (!(node instanceof HTMLElement) || node.matches(SKIPPED) || node.hidden) {
    return "";
  }

  if (node.matches(".demo-docs__example-tabs")) {
    return exampleTabs(node);
  }

  if (node.matches(".demo-docs__code-block")) {
    return codeBlock(node);
  }

  switch (node.tagName) {
    case "H1":
      return `# ${inlineChildren(node)}\n\n`;
    case "H2":
      return `## ${inlineChildren(node)}\n\n`;
    case "H3":
      return `### ${inlineChildren(node)}\n\n`;
    case "H4":
      return `#### ${inlineChildren(node)}\n\n`;
    case "P": {
      const text = inlineChildren(node);

      return text ? `${text}\n\n` : "";
    }

    case "UL":
    case "OL":
      return list(node);
    case "PRE":
      return fence(node.textContent ?? "", languageOf(node));
    case "TABLE":
      return node instanceof HTMLTableElement ? table(node) : "";
    default:
      return Array.from(node.childNodes, block).join("");
  }
}

export function pageToMarkdown(article: HTMLElement): string {
  const body = Array.from(article.childNodes, block).join("").replace(/\n{3,}/g, "\n\n").trim();

  return `Source: ${window.location.href}\n\n${body}\n`;
}
