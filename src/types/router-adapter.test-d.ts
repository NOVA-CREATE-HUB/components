import { test } from "vitest";

import type { RouterAdapterValue } from "./router-adapter";

type Setter = RouterAdapterValue["setSearchParams"];

const navigate = (_to: string): Promise<void> => Promise.resolve();

const push = (_url: string): boolean => true;

const search = (next: Parameters<Setter>[0]) => (next instanceof URLSearchParams ? next : next(new URLSearchParams())).toString();

test("a setter may return whatever its router returns, or false for a refused write", () => {
  // Each assignment fails to compile if the setter's return type rejects it.
  const returnsNavigate: Setter = next => navigate(`?${search(next)}`);
  const returnsPush: Setter = next => push(`?${search(next)}`);
  const refuses: Setter = () => false;
  const returnsNothing: Setter = () => undefined;

  void [returnsNavigate, returnsPush, refuses, returnsNothing];
});
