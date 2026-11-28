import type { RouterAdapterValue } from "../types/router-adapter";

type Setter = RouterAdapterValue["setSearchParams"];

/** What identifies a location: a router's location key, or an adapter's search string. */
export type LocationSource = string | URLSearchParams;

export interface SearchParamSnapshot {
  source: LocationSource;
  params: URLSearchParams;
  /** The path of the location, when it is known. */
  pathname?: string;
  /** A navigation to this same path that has started and not yet committed. */
  pending?: { key: string; params: URLSearchParams };
  /** The key of a started navigation to another path: the page is being left. */
  leaving?: string;
  /** Navigations blockers are holding (`blocked`) or letting through (`proceeding`), by the held location's key. */
  held?: { state: "blocked" | "proceeding"; key: string }[];
}

/** A router or history that reports its location outside React. A data router can also be subscribed to for pending navigations. */
export interface SearchParamRouter {
  read: () => SearchParamSnapshot;
  subscribe?: (onChange: () => void) => () => void;
}

export type SearchParamIntent =
  /** A write made through this state. */
  | { params: URLSearchParams }
  /** A table dropping its unsaved search edit. `value` is the search being written, when there is one. */
  | { searchKey: string; value?: string }
  /** A navigation this state did not write, to a new search, has started or landed. */
  | { navigation: URLSearchParams }
  /** A navigation away from this path started (`true`) or ended (`false`), or a blocker holds or released one; an unsaved edit waits meanwhile. */
  | { leaving: boolean }
  /** A blocker stopped a write; the location stayed on `stayed`. */
  | { blocked: URLSearchParams; stayed: URLSearchParams };

export class SearchParamState {
  private snapshot: SearchParamSnapshot = { source: "", params: new URLSearchParams() };
  private written: { source: LocationSource; params: URLSearchParams } | null = null;
  // Writes made since the location last moved, so a navigation they start or land is not mistaken for someone else's.
  private unsettled: string[] = [];
  private observed: LocationSource | undefined;
  private observedSearch: string | undefined;
  private pendingKey: string | undefined;
  private wasLeaving = false;
  // Own writes a blocker is holding, by the held location's key. One the reader lets through moves to `unsettled`.
  private heldWrites: { write: string; key: string }[] = [];
  // The pending navigation last announced, so its landing is not announced a second time.
  private announcedKey: string | undefined;
  private listeners = new Set<(intent: SearchParamIntent) => void>();
  private routerSubscribed = false;

  constructor(private router?: SearchParamRouter) {}

  /** The render's view of the location. A router's own view wins, except a history that has moved to another path than this render's. */
  update(snapshot: SearchParamSnapshot) {
    this.snapshot = snapshot;

    if (this.router) this.read();
    else this.observe(snapshot.source, snapshot.params);
  }

  read() {
    const live = this.router?.read();
    // A history (no subscription) may already show another page's location; this page still writes relative to its own.
    const elsewhere = live !== undefined && !this.router?.subscribe && this.snapshot.pathname !== undefined && live.pathname !== this.snapshot.pathname;
    const current = live && !elsewhere ? live : this.snapshot;

    this.settleHeld(current);
    this.observe(current.source, current.params);
    this.trackLeaving(current);

    return { ...current, latest: current.pending?.params ?? this.written?.params ?? current.params };
  }

  /**
   * Writes from the newest pending or written params, so back-to-back writes compose.
   * With `chains`, the adapter chains updaters itself, so the updater reaches it and its own queued value is the base.
   */
  write(set: Setter, next: Parameters<Setter>[0], options?: Parameters<Setter>[1], chains = false) {
    const current = this.read();
    const resolve = (base: URLSearchParams) => (next instanceof URLSearchParams ? next : next(new URLSearchParams(base)));
    const params = resolve(current.latest);
    const search = params.toString();
    const heldBefore = new Set((current.held ?? []).map(item => item.key));

    const writtenBefore = this.written;
    const before = this.unsettled;

    this.written = { source: current.source, params };

    // A new navigation aborts the one loading, so the writes it carried will never land. A write that changes nothing settles at once.
    if (current.pending) this.unsettled = [];

    if (search !== current.params.toString()) this.unsettled = [...this.unsettled, search];

    // `false` from the adapter: it refused the write, so the next one must not build on it.
    // The setter is typed `void` so any adapter fits; its actual return is read only to spot `false`.
    const outcome: unknown = set(chains && !(next instanceof URLSearchParams) ? resolve : params, options);

    if (outcome === false) {
      this.written = writtenBefore;
      this.unsettled = before;

      return;
    }

    // A blocker that held this write holds a location key it did not hold before, while the location and any loading navigation are unchanged.
    const after = this.router?.read();
    const block = after?.held?.find(item => item.state === "blocked" && !heldBefore.has(item.key));

    if (after && block && after.source === current.source && after.pending?.key === current.pending?.key) {
      this.written = null;
      // A held write aborts nothing, so the writes still loading keep their record.
      this.unsettled = before;
      this.heldWrites.push({ write: search, key: block.key });
      this.announce({ blocked: params, stayed: after.params });

      return;
    }

    this.listeners.forEach(listener => listener({ params }));
  }

  /** Drop a table's unsaved edit. `value` names the search being written, so the input that wrote it keeps its text. */
  cancelSearch(searchKey: string, value?: string) {
    this.listeners.forEach(listener => listener({ searchKey, value }));
  }

  /** Listens from an effect, so the router is only subscribed in the browser (a static router throws on subscribe). The router subscription lives as long as the router. */
  subscribe(listener: (intent: SearchParamIntent) => void) {
    // Record where the first listener starts, so a leave already under way is known; later listeners must not swallow the end of one.
    if (!this.listeners.size) this.wasLeaving = this.leaving(this.router?.read() ?? this.snapshot);
    this.read();
    this.listeners.add(listener);

    if (this.router?.subscribe && !this.routerSubscribed) {
      this.routerSubscribed = true;
      this.router.subscribe(() => this.routerChanged());
    }

    return () => { this.listeners.delete(listener); };
  }

  /** Announces a leave starting or ending, whichever read sees it: a blocker that unmounts while holding one notifies no subscriber. */
  private trackLeaving(current: SearchParamSnapshot) {
    const leaving = this.leaving(current);

    if (leaving !== this.wasLeaving) this.announce({ leaving });
    this.wasLeaving = leaving;
  }

  /** True once the last render shows the location the router is on, so a write would land on the page the reader sees. */
  renderCaughtUp() {
    const live = this.router?.read();

    return !live || !this.router?.subscribe || live.source === this.snapshot.source;
  }

  /** The location the last render showed. */
  renderedSource() {
    return this.snapshot.source;
  }

  /** The path the router is on now, when it knows one. */
  currentPathname() {
    return (this.router?.read() ?? this.snapshot).pathname;
  }

  /** True while a navigation away from this path loads or a blocker holds a navigation: a debounced write now would cancel it. */
  isLeaving() {
    return this.leaving(this.read());
  }

  private leaving(current: SearchParamSnapshot) {
    return current.leaving !== undefined || (current.held ?? []).some(item => item.state === "blocked");
  }

  /** Delivered after the current commit, so an input re-subscribing between keystrokes still hears it. */
  private announce(intent: SearchParamIntent) {
    queueMicrotask(() => this.listeners.forEach(listener => listener(intent)));
  }

  /** A held write is own only while its blocker holds it; once let through it lands as own, and once the reader stays or the blocker goes it is forgotten. */
  private settleHeld(current: SearchParamSnapshot) {
    if (!this.heldWrites.length) return;
    const states = new Map((current.held ?? []).map(item => [item.key, item.state]));

    for (const held of this.heldWrites) {
      if (states.get(held.key) === "proceeding") this.unsettled.push(held.write);
    }

    this.heldWrites = this.heldWrites.filter(held => states.get(held.key) === "blocked");
  }

  /** A write only stands in for the location it was made from; once the location moves, the location carries it or it never landed. */
  private observe(source: LocationSource, params: URLSearchParams) {
    if (source === this.observed) return;
    const first = this.observed === undefined;
    const search = params.toString();
    const landed = this.unsettled.lastIndexOf(search);
    const own = landed !== -1;
    const announced = source === this.announcedKey;
    // A move that keeps the search string (a hash, the same address again) does not replace an edit.
    const searchChanged = search !== this.observedSearch;

    this.observed = source;
    this.observedSearch = search;
    this.written = null;
    // An own write landing settles it and every older one; newer ones may still land. Someone else's navigation supersedes them all.
    this.unsettled = own ? this.unsettled.slice(landed + 1) : [];

    // Someone else's navigation landed: inputs drop an edit it does not carry, even when a table write lands right after it. One announced at its start is not announced again, so text typed while it loaded stays.
    if (!first && !own && !announced && searchChanged) this.announce({ navigation: params });
  }

  private routerChanged() {
    const current = this.read();
    const pending = current.pending;

    if (pending?.key === this.pendingKey) return;
    this.pendingKey = pending?.key;

    if (!pending || this.unsettled.includes(pending.params.toString()) || pending.params.toString() === current.params.toString()) return;
    this.announcedKey = pending.key;
    this.announce({ navigation: pending.params });
  }
}

const states = new WeakMap<Setter, SearchParamState>();

export function registerSearchParamState(setter: Setter, state: SearchParamState) {
  states.set(setter, state);
}

export function searchParamState(setter: Setter) {
  return states.get(setter);
}
