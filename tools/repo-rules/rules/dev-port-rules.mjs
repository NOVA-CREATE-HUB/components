// The dev server names an explicit port and refuses to drift.
//
// Vite takes the next free port when its own is busy and says nothing, while the sign-in
// callback URL stays where it was. The user is then sent to a port that is dead, or to a
// second copy of the app that holds none of their sign-in state. String based on purpose:
// a rule that is easy to read is worth more here than a clever one.
import fs from 'node:fs';
import path from 'node:path';

import { IS_APP, ROOT, rel } from '../lib/core.mjs';

const VITE_CONFIG = path.join(ROOT, 'vite.config.ts');

const PACKAGE_JSON = path.join(ROOT, 'package.json');

/** 1-based line number of the first match, or 1 when there is none to point at. */
function lineOfMatch(text, pattern) {
  const match = text.match(pattern);

  if (!match || match.index === undefined) return 1;

  return text.slice(0, match.index).split('\n').length;
}

export const devServerPortPinned = {
  id: 'dev-server-port-pinned',
  doc: 'The dev server names an explicit port and sets strictPort, so it cannot silently move.',
  why: 'Vite takes the next free port when its own is busy and says nothing, while the sign-in callback URL stays where it was. The user is then sent to a port that is dead, or to a second copy of the app that has none of their sign-in state, which surfaces as a claim that no matching state was found in storage. Two of the three applications were already drifting when this rule was written.',
  check() {
    const out = [];

    if (!IS_APP) return out;

    let vite = '';

    try {
      vite = fs.readFileSync(VITE_CONFIG, 'utf8');
    } catch {
      out.push({
        file: rel(VITE_CONFIG),
        line: 1,
        message: 'vite.config.ts is missing, so the dev port is not pinned anywhere',
      });

      return out;
    }

    // The head of the server block, from `server:` up to the proxy section. Both the port
    // and strictPort live there; reading only this slice keeps a `port` mentioned in a
    // comment elsewhere from passing the check.
    const serverAt = vite.indexOf('server:');
    let serverHead = '';

    if (serverAt !== -1) {
      const proxyAt = vite.indexOf('proxy:', serverAt);
      const end = proxyAt === -1 ? serverAt + 500 : proxyAt;
      serverHead = vite.slice(serverAt, end);
    }

    if (!/\bport\b/.test(serverHead)) {
      out.push({
        file: rel(VITE_CONFIG),
        line: serverAt === -1 ? 1 : lineOfMatch(vite, /server:/),
        message:
          'the server block names no port, so Vite takes the next free one when its own is busy: set port in the server block',
      });
    }

    if (!/strictPort\s*:\s*true/.test(vite)) {
      out.push({
        file: rel(VITE_CONFIG),
        line: serverAt === -1 ? 1 : lineOfMatch(vite, /server:/),
        message:
          'strictPort is absent, so Vite drifts to the next free port instead of failing: set strictPort: true in the server block',
      });
    }

    let dev = '';

    try {
      dev = JSON.parse(fs.readFileSync(PACKAGE_JSON, 'utf8')).scripts?.dev ?? '';
    } catch {
      out.push({
        file: rel(PACKAGE_JSON),
        line: 1,
        message: 'package.json cannot be read, so the dev script cannot be checked',
      });

      return out;
    }

    if (!dev.includes('--port')) {
      out.push({
        file: rel(PACKAGE_JSON),
        line: lineOfMatch(fs.readFileSync(PACKAGE_JSON, 'utf8'), /"dev"\s*:/),
        message: `the dev script (${dev || 'missing'}) names no port: run vite with --port <port> --strictPort`,
      });
    }

    return out;
  },
};

export default [devServerPortPinned];
