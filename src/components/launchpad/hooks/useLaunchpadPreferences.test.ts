import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { LAUNCHPAD_STORAGE_KEY, folderTileId, sanitiseFolderName, spliceOrder, useLaunchpadPreferences } from "./useLaunchpadPreferences";

/** A stored layout as another site could plant it: nothing in it is trusted. */
interface PlantedLayout {
  order: unknown[];
  seen: string[] | null;
  folders: unknown[];
  at: number;
}

function setCookie(key: string, layout: PlantedLayout) {
  document.cookie = `${key}=${encodeURIComponent(JSON.stringify(layout))}; Path=/`;
}

function clearCookies() {
  document.cookie.split("; ").forEach((part) => {
    document.cookie = `${part.split("=")[0]}=; Path=/; Max-Age=0`;
  });
}

afterEach(() => {
  window.localStorage.clear();
  clearCookies();
});

describe("useLaunchpadPreferences", () => {
  it("files a system shown alone because the rest of its folder is hidden, and keeps the new folder", () => {
    // F1 holds a and b; this reader can no longer open b, so a shows as a plain tile.
    window.localStorage.setItem(`${LAUNCHPAD_STORAGE_KEY}-hidden`, JSON.stringify({ order: ["folder:F1", "c"], seen: null, folders: [{ id: "F1", name: "Old", apps: ["a", "b"] }], at: 1 }));
    const { result } = renderHook(() => useLaunchpadPreferences("hidden"));

    act(() => result.current.merge(["a", "c"], "c", "a", "Pair"));

    const pair = result.current.folders.find((folder) => folder.name === "Pair");

    expect(pair?.apps).toEqual(["c", "a"]);
    expect(result.current.folders.some((folder) => folder.id === "F1")).toBe(false);
    expect(result.current.order).toEqual(["b", folderTileId(pair?.id ?? "")]);
  });

  it("keeps the place of systems another app does not list when a tile is moved", () => {
    window.localStorage.setItem(`${LAUNCHPAD_STORAGE_KEY}-shorter`, JSON.stringify({ order: ["d", "a", "b", "c"], seen: null, folders: [], at: 1 }));
    const { result } = renderHook(() => useLaunchpadPreferences("shorter"));

    act(() => result.current.move(["a", "b", "c"], "c", "a"));

    expect(result.current.order).toEqual(["d", "c", "a", "b"]);
  });

  it("splices a dissolved folder's systems into the places it held", () => {
    expect(spliceOrder(["x", "folder:F", "c"], ["folder:F", "c"], ["b", "a", "c"])).toEqual(["x", "b", "a", "c"]);
  });

  it("leaves one reader's layout cookie on the browser", () => {
    const first = renderHook(() => useLaunchpadPreferences("reader-one"));
    act(() => first.result.current.move(["a", "b"], "a", "b"));

    const second = renderHook(() => useLaunchpadPreferences("reader-two"));
    act(() => second.result.current.move(["a", "b"], "b", "a"));

    const names = document.cookie.split("; ").map((part) => part.split("=")[0]);

    expect(names).toContain(`${LAUNCHPAD_STORAGE_KEY}-reader-two`);
    expect(names).not.toContain(`${LAUNCHPAD_STORAGE_KEY}-reader-one`);
    // The first reader's layout still holds in this app.
    expect(renderHook(() => useLaunchpadPreferences("reader-one")).result.current.order).toEqual(["b", "a"]);
  });

  it("keeps this origin's newer layout when the shared copy is older or damaged", () => {
    setCookie(LAUNCHPAD_STORAGE_KEY, { order: ["old"], seen: null, folders: [], at: 1 });
    window.localStorage.setItem(LAUNCHPAD_STORAGE_KEY, JSON.stringify({ order: ["new", "old"], seen: ["new"], folders: [], at: 2 }));

    const { result, unmount } = renderHook(() => useLaunchpadPreferences());

    expect(result.current.order).toEqual(["new", "old"]);
    unmount();

    document.cookie = `${LAUNCHPAD_STORAGE_KEY}=%7Bnot-json; Path=/`;

    expect(renderHook(() => useLaunchpadPreferences()).result.current.order).toEqual(["new", "old"]);
  });

  it("saves a layout too long for a cookie without losing it on the next read", () => {
    const ids = Array.from({ length: 60 }, (_, index) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`);
    const { result } = renderHook(() => useLaunchpadPreferences("long"));

    act(() => result.current.markSeen(ids));
    act(() => result.current.move(ids, ids[0], ids[59]));

    expect(result.current.order).toHaveLength(60);
    expect(result.current.order[59]).toBe(ids[0]);
    expect(result.current.seen).toHaveLength(60);
  });

  it("bounds a layout planted by another site: bad entries are dropped one by one and names are cleaned", () => {
    setCookie(LAUNCHPAD_STORAGE_KEY, {
      order: ["a", 7, "a", "x".repeat(400), "b"],
      seen: null,
      at: 5,
      folders: [
        { id: "f", name: `‮evil\u0000${"n".repeat(500)}`, apps: ["a", "a", "b"] },
        { id: "f", name: "Twice", apps: ["c", "d"] },
        { id: "g", name: 3, apps: ["c"] },
      ],
    });

    const { result } = renderHook(() => useLaunchpadPreferences());

    expect(result.current.order).toEqual(["a", "b"]);
    expect(result.current.folders).toEqual([{ id: "f", name: `evil${"n".repeat(28)}`, apps: ["a", "b"] }]);
  });

  it("gives readers whose keys differ only in punctuation their own layouts", () => {
    const dotted = renderHook(() => useLaunchpadPreferences("john.doe@nova.gov.gh"));

    act(() => dotted.result.current.move(["a", "b"], "a", "b"));

    expect(renderHook(() => useLaunchpadPreferences("john_doe@nova.gov.gh")).result.current.order).toEqual([]);
  });

  it("dissolves a folder left with one system, which takes the folder's place", () => {
    const { result } = renderHook(() => useLaunchpadPreferences("folders"));

    act(() => result.current.merge(["a", "b", "c"], "b", "a", "Pair"));

    const folder = result.current.folders[0];

    expect(result.current.order).toEqual([folderTileId(folder.id), "c"]);

    act(() => result.current.removeFromFolder(result.current.order, folder.id, "a"));

    expect(result.current.folders).toEqual([]);
    expect(result.current.order).toEqual(["b", "a", "c"]);
  });

  it("keeps a layout arranged elsewhere when an app with nothing arranged records what it has shown", () => {
    // This origin holds the arrangement; the shared copy is a later app's first-use record with nothing arranged.
    window.localStorage.setItem("nova-launchpad-visit", JSON.stringify({ order: ["b", "a"], seen: ["a", "b"], folders: [], at: 1000 }));

    const sibling = renderHook(() => useLaunchpadPreferences("fresh"));

    act(() => sibling.result.current.markSeen(["a", "b", "c"]));

    // SAFETY: the hook wrote this value one line above, in the stored layout's shape.
    const firstUse = JSON.parse(window.localStorage.getItem("nova-launchpad-fresh") ?? "{}") as PlantedLayout;

    expect(firstUse.at).toBe(0);

    setCookie("nova-launchpad-visit", { order: [], seen: ["c"], folders: [], at: firstUse.at });

    const { result } = renderHook(() => useLaunchpadPreferences("visit"));

    expect(result.current.order).toEqual(["b", "a"]);
    expect(result.current.seen).toEqual(["a", "b", "c"]);
  });

  it("gives two long reader keys that differ only at the end their own layouts", () => {
    const first = renderHook(() => useLaunchpadPreferences(`${"a".repeat(499)}1`));

    act(() => first.result.current.move(["a", "b"], "a", "b"));

    expect(renderHook(() => useLaunchpadPreferences(`${"a".repeat(499)}2`)).result.current.order).toEqual([]);
  });

  it("reads a stored folder of one system, or a system filed twice, as no folder", () => {
    setCookie(LAUNCHPAD_STORAGE_KEY, {
      order: [],
      seen: null,
      at: 5,
      folders: [
        { id: "one", name: "One", apps: ["a"] },
        { id: "two", name: "Two", apps: ["b", "c"] },
        { id: "three", name: "Three", apps: ["c", "d"] },
      ],
    });

    expect(renderHook(() => useLaunchpadPreferences()).result.current.folders).toEqual([{ id: "two", name: "Two", apps: ["b", "c"] }]);
  });

  it("drops characters that do not print from a folder name", () => {
    expect(sanitiseFolderName(`${"n".repeat(31)}\u{1f600}`)).toBe(`${"n".repeat(31)}\u{1f600}`);
    // A flag and a joined emoji are one character each: kept whole at the limit, and never cut in half past it.
    expect(sanitiseFolderName(`${"n".repeat(31)}\u{1f1ec}\u{1f1ed}`)).toBe(`${"n".repeat(31)}\u{1f1ec}\u{1f1ed}`);
    expect(sanitiseFolderName(`${"n".repeat(32)}\u{1f1ec}\u{1f1ed}`)).toBe("n".repeat(32));
    expect(sanitiseFolderName("\u{1f469}\u200d\u{1f4bb} team")).toBe("\u{1f469}\u200d\u{1f4bb} team");
    expect(sanitiseFolderName(" a\u0000b‮c d​e\u0085 ")).toBe("abcde");
  });

  it("leaves a reader's shared copy alone when a page writes before its user id is known", () => {
    const reader = renderHook(() => useLaunchpadPreferences("alice"));
    act(() => reader.result.current.move(["a", "b"], "a", "b"));

    const anonymous = renderHook(() => useLaunchpadPreferences());
    act(() => anonymous.result.current.markSeen(["a", "b"]));

    expect(document.cookie.split("; ").map((part) => part.split("=")[0])).toContain(`${LAUNCHPAD_STORAGE_KEY}-alice`);
  });

  it("puts a reader's shared copy back from this app's own copy when it is missing", () => {
    window.localStorage.setItem(`${LAUNCHPAD_STORAGE_KEY}-bob`, JSON.stringify({ order: ["b", "a"], seen: null, folders: [], at: 5 }));

    renderHook(() => useLaunchpadPreferences("bob"));

    expect(document.cookie.split("; ").map((part) => part.split("=")[0])).toContain(`${LAUNCHPAD_STORAGE_KEY}-bob`);
  });

  it("writes this app's layout back only when it is newer than the shared copy", () => {
    const key = `${LAUNCHPAD_STORAGE_KEY}-carol`;

    // App 2 holds an older layout than the one app 1 shared.
    setCookie(key, { order: ["a", "b"], seen: null, folders: [], at: 2000 });
    window.localStorage.setItem(key, JSON.stringify({ order: ["b", "a"], seen: null, folders: [], at: 1000 }));

    const older = renderHook(() => useLaunchpadPreferences("carol"));

    expect(older.result.current.order).toEqual(["a", "b"]);
    expect(decodeURIComponent(document.cookie)).toContain('"at":2000');
    older.unmount();

    // This origin's layout is the newer one: it is shared again.
    window.localStorage.setItem(key, JSON.stringify({ order: ["c", "a", "b"], seen: null, folders: [], at: 3000 }));
    renderHook(() => useLaunchpadPreferences("carol"));

    expect(decodeURIComponent(document.cookie)).toContain('"at":3000');
  });

  it("leaves a stamped marker for a layout too long to share, which an older, shorter copy does not replace", () => {
    const key = `${LAUNCHPAD_STORAGE_KEY}-dan`;
    const ids = Array.from({ length: 200 }, (_, index) => `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`);
    const long = renderHook(() => useLaunchpadPreferences("dan"));

    act(() => long.result.current.move(ids, ids[0], ids[199]));

    const marker = decodeURIComponent(document.cookie);

    expect(marker).toContain('"withheld":true');
    long.unmount();

    // Another app opens with an older, shorter layout of its own.
    window.localStorage.setItem(key, JSON.stringify({ order: ["a", "b"], seen: null, folders: [], at: 1 }));
    renderHook(() => useLaunchpadPreferences("dan"));

    expect(decodeURIComponent(document.cookie)).toBe(marker);
  });
});
