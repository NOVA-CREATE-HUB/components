import { useCallback, useEffect, useMemo, useSyncExternalStore } from "react";
import { z } from "zod";

/**
 * The reader's own Launchpad layout. It is kept in a cookie on the site's
 * parent domain, so every app under that domain (each on its own subdomain)
 * shows the same view, tile order, folder names and "New" markers, and in
 * localStorage as the copy for a browser that refuses the cookie. Nothing is
 * sent to or read from a server by this code.
 */
/** A folder the reader made by dropping one system onto another. */
export interface LaunchpadUserFolder {
  id: string;
  name: string;
  /** App ids, in the order they were added. */
  apps: string[];
}

/** The id a folder takes in the tile order, so it cannot collide with an app id. */
export const FOLDER_TILE_PREFIX = "folder:";

export function folderTileId(folderId: string): string {
  return `${FOLDER_TILE_PREFIX}${folderId}`;
}

export interface LaunchpadPreferences {
  /** Tile ids (app ids and folder tile ids) in the reader's order. Ids missing from it keep the server's order, after the listed ones. */
  order: string[];
  /** Ids the reader has already been shown. `null` until the first list is recorded, so nothing reads as new on first use. */
  seen: string[] | null;
  /** Folders exist only because the reader made them. */
  folders: LaunchpadUserFolder[];
}

export const LAUNCHPAD_STORAGE_KEY = "nova-launchpad";

/** Longest reader key kept in the storage name. */
const USER_KEY_MAX = 96;

/** A reader key as a storage name. Each character a cookie name does not allow becomes its code, and a key too long to keep whole ends in a number made from all of it, so two readers never share a name. */
function storageName(userKey: string): string {
  const encoded = userKey.replace(/[^A-Za-z0-9-]/g, (character) => `_${(character.codePointAt(0) ?? 0).toString(16)}`);

  if (encoded.length <= USER_KEY_MAX) return encoded;

  const digest = [...userKey].reduce((sum, character) => (Math.imul(sum, 31) + (character.codePointAt(0) ?? 0)) >>> 0, 7);

  return `${encoded.slice(0, USER_KEY_MAX)}-${digest.toString(36)}`;
}

const DEFAULTS: LaunchpadPreferences = { order: [], seen: null, folders: [] };

export const DEFAULT_FOLDER_NAME = "Folder";

const FOLDER_NAME_MAX = 32;

/** Bounds on what a stored layout may hold, so a value planted by another site under the parent domain stays small. */
const ID_MAX = 128;

const IDS_MAX = 500;

const FOLDERS_MAX = 100;

/** Code point ranges a folder name never keeps: controls (a null byte among them), zero-width marks, line separators and direction overrides. */
const UNPRINTABLE: readonly (readonly [number, number])[] = [
  [0x00, 0x1f],
  [0x7f, 0x9f],
  [0xad, 0xad],
  [0x34f, 0x34f],
  [0x61c, 0x61c],
  [0x180e, 0x180e],
  // U+200C and U+200D stay: they join letters in some scripts and build family and flag emoji.
  [0x200b, 0x200b],
  [0x200e, 0x200f],
  [0x2028, 0x202e],
  [0x2060, 0x2069],
  [0xfeff, 0xfeff],
  [0xfff9, 0xfffb],
  [0xe0000, 0xe007f],
];

function isPrintable(character: string): boolean {
  const code = character.codePointAt(0) ?? 0;

  return !UNPRINTABLE.some(([from, to]) => code >= from && code <= to);
}

const JOINER = 0x200d;

/** Code points that belong to the character before them: accents, variation selectors and skin tones. */
const ATTACHED: readonly (readonly [number, number])[] = [
  [0x300, 0x36f],
  [0xfe00, 0xfe0f],
  [0x1f3fb, 0x1f3ff],
];

function isFlagHalf(code: number): boolean {
  return code >= 0x1f1e6 && code <= 0x1f1ff;
}

/** A text as the characters a reader sees: a joined emoji, a flag or an accented letter is one. */
function wholeCharacters(text: string): string[] {
  const characters: string[] = [];
  let flagHalves = 0;
  let joined = false;

  for (const point of text) {
    const code = point.codePointAt(0) ?? 0;
    const attaches = code === JOINER || ATTACHED.some(([from, to]) => code >= from && code <= to) || (isFlagHalf(code) && flagHalves % 2 === 1);

    if (characters.length > 0 && (attaches || joined)) characters[characters.length - 1] += point;
    else characters.push(point);

    flagHalves = isFlagHalf(code) ? flagHalves + 1 : 0;
    joined = code === JOINER;
  }

  return characters;
}

/** A folder name is the reader's own text: characters that do not print are dropped and the length is capped. */
export function sanitiseFolderName(name: string): string {
  // Cut on whole characters as a reader counts them, so a flag or a joined emoji at the limit is never split.
  return wholeCharacters([...name].filter(isPrintable).join("").trim()).slice(0, FOLDER_NAME_MAX).join("").trim();
}

/** A list of ids: entries that are not ids are dropped one by one, and so are repeats. */
const idSchema = z.string().min(1).max(ID_MAX);

const idList = z.array(z.unknown()).transform((entries) => [...new Set(entries.flatMap((entry) => idSchema.safeParse(entry).data ?? []))].slice(0, IDS_MAX));

const folderSchema = z.object({ id: idSchema, name: z.string(), apps: idList });

/** Folders: a damaged one is dropped alone, a repeated id keeps its first folder, a system stays in the first folder that names it, a folder left with fewer than two systems is no folder, and a name is cleaned as it is on entry. */
const folderList = z.array(z.unknown()).transform((entries) => {
  const folders = new Map<string, LaunchpadUserFolder>();
  const filed = new Set<string>();

  for (const entry of entries) {
    const folder = folderSchema.safeParse(entry);

    if (!folder.success || folders.has(folder.data.id)) continue;

    const apps = folder.data.apps.filter((id) => !filed.has(id));

    if (apps.length < 2) continue;

    apps.forEach((id) => filed.add(id));
    folders.set(folder.data.id, { id: folder.data.id, apps, name: sanitiseFolderName(folder.data.name) || DEFAULT_FOLDER_NAME });
  }

  return [...folders.values()].slice(0, FOLDERS_MAX);
});

/** What storage may hold. A field that does not parse falls back on its own, so one bad value does not reset the rest. */
const storedSchema = z.object({
  order: idList.catch(DEFAULTS.order),
  seen: idList.nullable().catch(DEFAULTS.seen),
  folders: folderList.catch(DEFAULTS.folders),
  /** When the layout was saved, in milliseconds. The newest copy wins. */
  at: z.number().finite().nonnegative().catch(0),
});

/**
 * The shared copy left when the newest layout is too long for a cookie: it carries that layout's stamp and nothing
 * else, so an app holding an older layout knows a newer one exists and never writes its own back over it.
 */
const markerSchema = z.object({ withheld: z.literal(true), at: z.number().finite().nonnegative() });

/** A stamp as this browser reads it. */
interface Stamp {
  /** The stamp as it counts now: never ahead of this clock. */
  at: number;
  /** The stamp as it was written. */
  stamp: number;
}

interface StoredLayout {
  value: LaunchpadPreferences;
  /** The stamp as it counts now: never ahead of this clock. */
  at: number;
  /** The stamp as it was written. */
  stamp: number;
}

const listeners = new Set<() => void>();

const snapshots = new Map<string, { signature: string; value: LaunchpadPreferences; at: number; ceiling: number }>();

/** The last layout written by this page, for a browser that blocks both cookies and storage. */
const memory = new Map<string, string>();

/** Every copy is stamped by this browser's own clock, so a stamp ahead of it by more than this is not believed. */
const CLOCK_SLACK_MS = 2000;

function believe(at: number): Stamp {
  const now = Date.now();

  // A stamp just ahead of the clock is read as now, so it never outranks what the reader does next.
  const believed = at <= now + CLOCK_SLACK_MS;

  // The stamp kept for the next write stays inside the slack, so the stamp written above it is believed in its turn.
  return { at: believed ? Math.min(at, now) : 0, stamp: believed ? Math.min(at, now + CLOCK_SLACK_MS - 1) : 0 };
}

/** The stamp of a marker left in place of a layout too long to share, or `null` for anything else. */
function parseMarker(raw: string | null): Stamp | null {
  if (!raw) return null;

  try {
    const marker = markerSchema.safeParse(JSON.parse(raw));

    return marker.success ? believe(marker.data.at) : null;
  } catch {
    return null;
  }
}

function parse(raw: string | null): StoredLayout | null {
  // A marker holds no layout: read as one, it would stand for an empty arrangement.
  if (!raw || parseMarker(raw)) return null;

  try {
    const stored = storedSchema.safeParse(JSON.parse(raw));

    if (!stored.success) return null;

    const { at, ...value } = stored.data;

    return { value, ...believe(at) };
  } catch {
    return null;
  }
}

/** A year: the layout is the reader's own and should outlast a session. */
const COOKIE_MAX_AGE_SECONDS = 31_536_000;

/** Browsers refuse a cookie over about 4096 bytes, name and attributes included. */
const COOKIE_MAX_LENGTH = 3800;

const PROBE_COOKIE = "nova-launchpad-probe";

let parentDomain: string | null | undefined;

/** Every value held under `name`: a cookie set on a longer path by another site can sit beside this one. */
function cookieValues(name: string): string[] {
  const prefix = `${name}=`;

  return document.cookie
    .split("; ")
    .filter((part) => part.startsWith(prefix))
    .map((part) => part.slice(prefix.length));
}

/**
 * The widest domain this page may set a cookie on, found by asking the
 * browser: it refuses a public suffix (`gov.gh`) and accepts the first
 * registrable domain above it (`nova.gov.gh`). `null` on localhost or an IP
 * address, where a host cookie is already shared across ports. The probe
 * carries a value of its own, so a probe cookie left by another site is not
 * mistaken for an answer.
 */
function cookieDomain(): string | null {
  if (parentDomain !== undefined) return parentDomain;

  const labels = window.location.hostname.split(".");
  parentDomain = null;

  if (labels.length < 2 || /^[\d.]+$/.test(window.location.hostname)) return parentDomain;

  const token = Math.random().toString(36).slice(2);

  for (let index = labels.length - 2; index >= 0; index -= 1) {
    const candidate = labels.slice(index).join(".");
    document.cookie = `${PROBE_COOKIE}=${token}; Domain=${candidate}; Path=/; Max-Age=30; SameSite=Lax`;

    if (cookieValues(PROBE_COOKIE).includes(token)) {
      document.cookie = `${PROBE_COOKIE}=; Domain=${candidate}; Path=/; Max-Age=0; SameSite=Lax`;
      parentDomain = candidate;

      break;
    }
  }

  return parentDomain;
}

function cookieAttributes(maxAge: number): string {
  const domain = cookieDomain();
  const scope = domain ? `; Domain=${domain}` : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";

  return `${scope}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secure}`;
}

/**
 * Saves the shared copy. A layout too long for a cookie is saved without the list of systems already shown, which
 * every app can rebuild; one still too long leaves a stamped marker, so no app takes an older layout for the current
 * one, or writes one back. This origin keeps the full layout either way.
 */
function writeCookie(key: string, stored: LaunchpadPreferences & { at: number }) {
  // Only a known reader clears the others: a page that writes before its user id has loaded writes the unscoped
  // layout, and must not delete the signed-in reader's shared copy.
  if (key.startsWith(`${LAUNCHPAD_STORAGE_KEY}-`)) expireOtherReaders(key);

  const fits = (raw: string) => key.length + raw.length <= COOKIE_MAX_LENGTH;
  const full = encodeURIComponent(JSON.stringify(stored));
  const compact = fits(full) ? full : encodeURIComponent(JSON.stringify({ ...stored, seen: undefined }));

  const marker = encodeURIComponent(JSON.stringify({ withheld: true, at: stored.at }));

  document.cookie = `${key}=${fits(compact) ? compact : marker}${cookieAttributes(COOKIE_MAX_AGE_SECONDS)}`;
}

/**
 * Removes the shared copy of every other reader on this browser. Each copy is sent with every request to every app
 * under the parent domain, so ten readers on a shared computer would pass the common 8 KB header limit and break
 * sign-in. Their layouts stay in each app's own storage, where they still apply.
 */
function expireOtherReaders(key: string) {
  const prefix = `${LAUNCHPAD_STORAGE_KEY}-`;

  for (const part of document.cookie.split("; ")) {
    const name = part.slice(0, Math.max(part.indexOf("="), 0));

    if (name !== key && name !== PROBE_COOKIE && name.startsWith(prefix)) document.cookie = `${name}=${cookieAttributes(0)}`;
  }
}

/** The stamps of the shared copies, layouts and markers alike. A damaged value counts for nothing. */
function sharedStamps(key: string): number[] {
  return cookieValues(key).flatMap((shared) => {
    try {
      const raw = decodeURIComponent(shared);
      const stamp = parse(raw) ?? parseMarker(raw);

      return stamp ? [stamp.stamp] : [];
    } catch {
      return [];
    }
  });
}

/**
 * Writes this origin's layout to the shared cookie when it is newer than every shared copy, keeping its own stamp. A
 * missing cookie (cleared with another reader's) is filled; an older origin never writes over a newer copy or marker.
 */
function restoreSharedCopy(key: string) {
  try {
    const local = parse(window.localStorage.getItem(key));

    if (!local || sharedStamps(key).some((stamp) => stamp >= local.stamp)) return;

    writeCookie(key, { ...local.value, at: local.stamp });
  } catch {
    // Storage or cookies are blocked: there is nothing to restore from, or nowhere to restore to.
  }
}

/** Every copy this page can reach: this origin's first, then the shared ones. */
function readCopies(key: string): string[] {
  const copies: string[] = [];

  try {
    const local = window.localStorage.getItem(key);

    if (local) copies.push(local);
  } catch {
    // Storage is blocked (private mode, a sandboxed frame): the page's own copy below stands in.
    const kept = memory.get(key);

    if (kept) copies.push(kept);
  }

  try {
    for (const shared of cookieValues(key)) {
      try {
        copies.push(decodeURIComponent(shared));
      } catch {
        // A damaged value is skipped; the other copies still count.
      }
    }
  } catch {
    // Cookies are blocked: this origin's copy holds the layout.
  }

  return copies;
}

function read(key: string): LaunchpadPreferences {
  const copies = readCopies(key);
  const signature = copies.join("\n");
  const cached = snapshots.get(key);

  if (cached && cached.signature === signature) return cached.value;

  const layouts = copies.map(parse).filter((layout) => layout !== null);
  // The newest copy is the layout; on a tie this origin's copy, read first, stands.
  const newest = layouts.reduce<StoredLayout | null>((best, layout) => (best === null || layout.at > best.at ? layout : best), null);
  // What has been shown is the same fact in every app: the lists of every copy are joined.
  const lists = layouts.flatMap((layout) => (layout.value.seen === null ? [] : [layout.value.seen]));
  const seen = lists.length > 0 ? [...new Set(lists.flat())] : null;
  const value = newest ? { ...newest.value, seen } : DEFAULTS;

  // A marker stands for a newer layout this app cannot read: its stamp counts, so the next arrangement is stamped
  // above every copy read here, as each was written.
  const markers = copies.map(parseMarker).filter((marker) => marker !== null);

  snapshots.set(key, { signature, value, at: newest?.at ?? 0, ceiling: Math.max(0, ...layouts.map((layout) => layout.stamp), ...markers.map((marker) => marker.stamp)) });

  return value;
}

/**
 * Saves a layout. Only a change to the arrangement (the order, the folders) takes a new stamp: recording what has
 * been shown keeps the stamp the layout had, so an app opened for the first time, with nothing arranged, never
 * outranks the layout the reader made elsewhere.
 */
function write(key: string, value: LaunchpadPreferences, arranged = true) {
  const held = snapshots.get(key);
  // A new arrangement is always newer than every copy it replaces, whatever the clock did in between.
  const stored = { ...value, at: arranged ? Math.max(Date.now(), (held?.ceiling ?? 0) + 1) : (held?.at ?? 0) };
  const raw = JSON.stringify(stored);

  memory.set(key, raw);

  try {
    writeCookie(key, stored);
  } catch {
    // Cookies are blocked: this origin's copy below still holds the layout.
  }

  try {
    window.localStorage.setItem(key, raw);
  } catch {
    // Kept in memory above.
  }

  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Another tab on this origin changed the layout.
  window.addEventListener("storage", listener);
  // Another app under the parent domain changed it: a cookie raises no event, so it is read again on return to this tab.
  window.addEventListener("focus", listener);
  document.addEventListener("visibilitychange", listener);

  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener("focus", listener);
    document.removeEventListener("visibilitychange", listener);
  };
}

/**
 * Puts a new arrangement of the tiles shown (`next`) into the saved order. The layout is shared across apps, and an
 * app may list fewer systems than another: ids this app does not show keep their place, and only the places of the
 * tiles it shows are refilled, in the new sequence.
 */
export function spliceOrder(stored: readonly string[], shown: readonly string[], next: readonly string[]): string[] {
  const listed = new Set(stored);
  const full = [...stored, ...shown.filter((id) => !listed.has(id))];
  const visible = new Set([...shown, ...next]);
  const order: string[] = [];
  let placed = 0;

  for (const id of full) {
    if (!visible.has(id)) order.push(id);
    else if (placed < next.length) {
      order.push(next[placed]);
      placed += 1;
    }
  }

  // More tiles than places (a folder dissolved into its systems): the rest follow the last one placed.
  const rest = next.slice(placed);
  const after = placed > 0 ? order.indexOf(next[placed - 1]) + 1 : order.length;

  order.splice(after, 0, ...rest);

  return order;
}

/**
 * Takes `ids` out of every folder but `keep`. A system is in one folder at most, and a stored folder that names a
 * system already filed elsewhere is dropped on the next read. A folder left with one system is dissolved, and that
 * system takes the folder's place.
 */
function unfile(folders: readonly LaunchpadUserFolder[], order: readonly string[], ids: ReadonlySet<string>, keep?: string) {
  const kept: LaunchpadUserFolder[] = [];
  const next = [...order];

  for (const folder of folders) {
    const apps = folder.id === keep ? folder.apps : folder.apps.filter((id) => !ids.has(id));

    if (apps.length === folder.apps.length) kept.push(folder);
    else if (apps.length > 1) kept.push({ ...folder, apps });
    else {
      // The system left takes the folder's place, and only that place.
      const rest = next.filter((id) => !apps.includes(id));
      const at = rest.indexOf(folderTileId(folder.id));

      if (at >= 0) rest.splice(at, 1, ...apps);
      else rest.push(...apps);

      next.splice(0, next.length, ...rest);
    }
  }

  return { folders: kept, order: next };
}

export interface UseLaunchpadPreferencesReturn extends LaunchpadPreferences {
  /** Moves `activeId` to the place `overId` holds, within `currentOrder` (every tile id as now shown). */
  move: (currentOrder: string[], activeId: string, overId: string) => void;
  /** Records ids as shown, so they stop reading as new. */
  markSeen: (ids: string[]) => void;
  /**
   * Drops the app `appId` onto the tile `targetId`. A folder takes the app in; an app becomes a new folder named
   * `name`, holding both, in the place the target held.
   */
  merge: (currentOrder: string[], targetId: string, appId: string, name: string) => void;
  /** Takes an app out of a folder and puts it after the folder. A folder left with one system is removed, and that system takes its place. */
  removeFromFolder: (currentOrder: string[], folderId: string, appId: string) => void;
  /** Saves the reader's name for a folder. An empty name is ignored. */
  renameFolder: (folderId: string, name: string) => void;
}

export function useLaunchpadPreferences(userKey?: string): UseLaunchpadPreferencesReturn {
  // A cookie name allows a narrow set of characters. Each other character becomes its code, so two readers never share a key.
  const key = userKey ? `${LAUNCHPAD_STORAGE_KEY}-${storageName(userKey)}` : LAUNCHPAD_STORAGE_KEY;

  const preferences = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => DEFAULTS,
  );

  // A reader's shared copy can be gone (another reader on this browser cleared it, or the browser did): this origin's
  // copy puts it back, so the other apps under the domain keep the reader's layout.
  useEffect(() => restoreSharedCopy(key), [key]);

  const move = useCallback(
    (currentOrder: string[], activeId: string, overId: string) => {
      const from = currentOrder.indexOf(activeId);
      const to = currentOrder.indexOf(overId);

      if (from < 0 || to < 0 || from === to) return;

      const order = [...currentOrder];
      order.splice(to, 0, ...order.splice(from, 1));
      const current = read(key);
      write(key, { ...current, order: spliceOrder(current.order, currentOrder, order) });
    },
    [key],
  );

  const markSeen = useCallback(
    (ids: string[]) => {
      const current = read(key);
      const seen = new Set(current.seen ?? []);
      const before = seen.size;
      ids.forEach((id) => seen.add(id));

      if (current.seen !== null && seen.size === before) return;

      write(key, { ...current, seen: [...seen] }, false);
    },
    [key],
  );

  const merge = useCallback(
    (currentOrder: string[], targetId: string, appId: string, name: string) => {
      const current = read(key);

      if (targetId === appId || appId.startsWith(FOLDER_TILE_PREFIX)) return;

      const withoutApp = currentOrder.filter((id) => id !== appId);

      if (targetId.startsWith(FOLDER_TILE_PREFIX)) {
        const target = current.folders.find((folder) => folderTileId(folder.id) === targetId);

        if (!target) return;

        // Out of any other folder first: one that still names it would make the next read drop this one.
        const unfiled = unfile(current.folders, spliceOrder(current.order, currentOrder, withoutApp), new Set([appId]), target.id);
        const folders = unfiled.folders.map((folder) => (folder.id === target.id && !folder.apps.includes(appId) ? { ...folder, apps: [...folder.apps, appId] } : folder));

        write(key, { ...current, folders, order: unfiled.order });

        return;
      }

      const folder: LaunchpadUserFolder = { id: Date.now().toString(36), name: sanitiseFolderName(name) || DEFAULT_FOLDER_NAME, apps: [targetId, appId] };
      // The folder takes the place the target tile held.
      const shown = withoutApp.map((id) => (id === targetId ? folderTileId(folder.id) : id));
      // Either system may still be filed in a folder whose other systems this reader can no longer open.
      const unfiled = unfile(current.folders, spliceOrder(current.order, currentOrder, shown), new Set([targetId, appId]));

      write(key, { ...current, folders: [...unfiled.folders, folder], order: unfiled.order });
    },
    [key],
  );

  const removeFromFolder = useCallback(
    (currentOrder: string[], folderId: string, appId: string) => {
      const current = read(key);
      const tile = folderTileId(folderId);
      const left = current.folders.find((folder) => folder.id === folderId)?.apps.filter((id) => id !== appId) ?? [];
      // A folder is two systems or more: the last one left takes the folder's place in the grid.
      const dissolved = left.length < 2;
      const folders = dissolved ? current.folders.filter((folder) => folder.id !== folderId) : current.folders.map((folder) => (folder.id === folderId ? { ...folder, apps: left } : folder));
      const at = currentOrder.indexOf(tile);
      const order = currentOrder.filter((id) => id !== appId && !left.includes(id));

      order.splice(at < 0 ? order.length : at + 1, 0, appId);

      if (dissolved) order.splice(order.indexOf(tile), 1, ...left);

      write(key, { ...current, folders, order: spliceOrder(current.order, currentOrder, order) });
    },
    [key],
  );

  const renameFolder = useCallback(
    (folderId: string, name: string) => {
      const current = read(key);
      const clean = sanitiseFolderName(name);

      if (!clean) return;

      write(key, { ...current, folders: current.folders.map((folder) => (folder.id === folderId ? { ...folder, name: clean } : folder)) });
    },
    [key],
  );

  return useMemo(
    () => ({ ...preferences, move, markSeen, merge, removeFromFolder, renameFolder }),
    [preferences, move, markSeen, merge, removeFromFolder, renameFolder],
  );
}

/** Puts `apps` in the reader's order. Apps the order does not name keep their place after the named ones. */
export function orderApps<App extends { id: string }>(apps: readonly App[], order: readonly string[]): App[] {
  if (order.length === 0) return [...apps];

  const rank = new Map(order.map((id, index) => [id, index]));

  return apps
    .map((app, index) => ({ app, index }))
    .sort((a, b) => {
      const left = rank.get(a.app.id);
      const right = rank.get(b.app.id);

      if (left !== undefined && right !== undefined) return left - right;

      if (left !== undefined) return -1;

      if (right !== undefined) return 1;

      return a.index - b.index;
    })
    .map(({ app }) => app);
}
