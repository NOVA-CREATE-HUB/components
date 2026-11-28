import type { TableError } from "../../types/table";
import { createContext, useContext } from "react";

export interface TableContextValue {
  paramPrefix: string | undefined;
  error?: TableError | null;
}

export const TableContext = /* @__PURE__ */ createContext<TableContextValue>({
  paramPrefix: undefined,
});

export function useTableContext() {
  return useContext(TableContext);
}
