import { createContext } from "react";
import type { ItemGridProps } from "../../types/item-browser";

export const ItemGridContext = createContext<Pick<ItemGridProps, "selection" | "bulkActions"> & { selectionActive: boolean }>({ selectionActive: false });
