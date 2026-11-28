// Icons come from Phosphor only (Manuel, 2026-10-24). lucide-react was removed from the library,
// and this rule keeps it out: an import in source or a docs page, or a declaration in package.json,
// fails the check, and with it the pre-push hook.
//
// It is a repo-level property, like radix-single-instance: it walks the folders that can hold an
// icon import itself instead of reading the staged file list, because the docs (`demo/`) and their
// MDX pages sit outside the harness's usual `src` scan and a package.json entry is not a source file.
import fs from 'node:fs';
import path from 'node:path';

import { ROOT } from '../lib/core.mjs';

const BANNED = 'lucide-react';

const DIRS = ['src', 'demo', 'mcp/src', 'e2e'];

const SKIP = /node_modules|[/\\]dist[/\\]|[/\\]generated[/\\]|\.d\.ts$/;

/** `from "lucide-react"`, `from 'lucide-react/icons/x'`, `import("lucide-react")`, `require('lucide-react')`. */
const IMPORT = /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s+)['"]lucide-react(?:\/[^'"]*)?['"]/;

function walk(dir, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);

    if (SKIP.test(full)) continue;

    if (entry.isDirectory()) walk(full, out);
    else if (/\.(ts|tsx|js|jsx|mjs|mdx)$/.test(full)) out.push(full);
  }
}

export const noLucideIcons = {
  id: 'no-lucide-icons',
  doc: 'Icons come from @phosphor-icons/react only. Import the Phosphor icon (`import { CaretDownIcon } from "@phosphor-icons/react/ssr"`) and remove lucide-react from package.json.',
  why: 'Two icon sets ship two drawing styles (Lucide strokes, Phosphor fills) and two dependencies. The library settled on Phosphor, so a Lucide icon draws in the wrong style and pulls back a package the library dropped.',
  check() {
    const out = [];

    try {
      const pkgPath = path.join(ROOT, 'package.json');
      const pkgText = fs.readFileSync(pkgPath, 'utf8');
      const pkg = JSON.parse(pkgText);
      const lines = pkgText.split('\n');

      for (const group of ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies']) {
        if (!pkg[group] || !(BANNED in pkg[group])) continue;
        const line = lines.findIndex((l) => l.includes(`"${BANNED}"`)) + 1;
        out.push({
          file: 'package.json',
          line: line || 1,
          message: `${BANNED} is declared in ${group}. Icons come from @phosphor-icons/react; remove it.`,
          snippet: `"${BANNED}" in ${group}`,
        });
      }
    } catch {
      // No readable package.json: nothing to check at the repo level.
    }

    const files = [];

    for (const dir of DIRS) {
      const abs = path.join(ROOT, dir);

      if (fs.existsSync(abs)) walk(abs, files);
    }

    for (const f of files) {
      const lines = fs.readFileSync(f, 'utf8').split('\n');

      lines.forEach((text, i) => {
        if (!IMPORT.test(text)) return;
        out.push({
          file: path.relative(ROOT, f),
          line: i + 1,
          message: `imports ${BANNED}. Use the matching icon from @phosphor-icons/react/ssr.`,
          snippet: text.trim(),
        });
      });
    }

    return out;
  },
};

export default [noLucideIcons];
