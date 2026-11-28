import type { HTMLAttributes, LiHTMLAttributes, ReactNode } from "react";

/** A file's name and type, enough to say what format it is. */
export interface FileDescriptor {
  filename?: string;
  mimeType?: string;
}

/** A recognised file format: what to call it and how to draw its tab. */
export interface FileKind {
  id: string;
  label: string;
  /** Three or four letters for the coloured tab on the file glyph. */
  short: string;
  /** Fill for that tab, as a CSS colour (a design token). */
  tint: string;
}

export interface FileTypeIconProps extends Omit<HTMLAttributes<SVGSVGElement>, "children"> {
  file: FileDescriptor;
  /** Rendered size in px. Default 36. */
  size?: number;
}

export type ItemView = "grid" | "list";

export interface ViewToggleProps {
  value: ItemView;
  onValueChange: (value: ItemView) => void;
  /** Names the group, e.g. `"Records layout"`. */
  label: string;
  /** The choice that comes first: the one the screen opens on. Default `"grid"`. */
  first?: ItemView;
  /** Default `"Grid view"`. */
  gridLabel?: string;
  /** Default `"List view"`. */
  listLabel?: string;
  className?: string;
}

export interface ItemCardClassNames {
  root?: string;
  header?: string;
  title?: string;
  preview?: string;
  footer?: string;
}

export interface ItemCardAction {
  id: string;
  label: string;
  icon?: ReactNode;
  onClick: () => void;
  variant?: "default" | "destructive";
  disabled?: boolean;
}

export interface ItemCardProps extends Omit<LiHTMLAttributes<HTMLLIElement>, "title"> {
  /** The item's name. It is the link to the item, and the whole card is its click target. */
  title: string;
  /** Where the card goes, through the app's router. */
  to: string;
  /** Sets the format icon and the placeholder when there is no preview. */
  file?: FileDescriptor;
  /** Your own icon beside the title, in place of the format icon. */
  icon?: ReactNode;
  /** An image of the item's first page or contents. */
  previewSrc?: string;
  /** The preview is still being fetched. */
  previewLoading?: boolean;
  /** The reader may not open this item: the title, preview and filer are hidden. */
  restricted?: boolean;
  /** Default `"Restricted"`. */
  restrictedLabel?: string;
  /** Who it belongs to or came from, as an avatar and a name. */
  owner?: string;
  /** The line under the owner, e.g. `"Filed · 24 Sept"`. */
  meta?: ReactNode;
  /** A reference shown in monospace, e.g. the record number. */
  reference?: string;
  /** A menu of actions in the corner, e.g. an `ActionMenu`. Sits above the card's link. */
  actions?: ReactNode;
  /** Permitted actions shared by the corner and right-click menus. */
  menuActions?: ItemCardAction[];
  /** Controlled selection. Checkboxes appear after the first item is selected from its menu. */
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
  classNames?: ItemCardClassNames;
}

export interface ItemGridClassNames {
  root?: string;
  header?: string;
  heading?: string;
  count?: string;
  grid?: string;
}

export interface ItemGridProps extends Omit<HTMLAttributes<HTMLElement>, "children"> {
  /** What the grid shows, e.g. `"Records in Finance"`. It names the section. */
  heading: string;
  /** The total, e.g. `"1,204 records"`. Hidden while loading. */
  countLabel?: ReactNode;
  /** Shows placeholder tiles instead of the items. */
  loading?: boolean;
  /** How many placeholder tiles. Default 8. */
  skeletonCount?: number;
  /** Shown when there are no items, e.g. an `EmptyState`. */
  empty?: ReactNode;
  /** The `ItemCard`s. */
  children?: ReactNode;
  /** Names the list for assistive tech. Default `"Items"`. */
  listLabel?: string;
  /** Default `"Loading items"`. */
  loadingLabel?: string;
  /** Selects the visible items; use indeterminate for a partial selection. */
  selection?: { checked: boolean | "indeterminate"; onCheckedChange: (checked: boolean) => void };
  /** Selection actions, such as TableBulkActions, above the tiles. */
  actions?: ReactNode;
  classNames?: ItemGridClassNames;
  /** Also available in each tile's context menu. Callbacks own the selected IDs. */
  bulkActions?: ItemCardAction[];
}

export interface FacetOption {
  value: string;
  label: string;
  /** How many items carry this value under the other filters. */
  count?: number;
}

export interface FacetFilterProps {
  /** What the facet filters by, e.g. `"Directorate"`. */
  label: string;
  /** The values picked. Empty means every value: the facet is not narrowing. */
  value: string[];
  onValueChange: (value: string[]) => void;
  options: FacetOption[];
  /** The entry that clears the facet, and the trigger text while nothing is picked. Default `"All <label>"`. */
  allLabel?: string;
  /** The field name a surrounding `TableFilter` reads, so it counts and clears this facet. */
  name?: string;
  /** The options are still being fetched. */
  loading?: boolean;
  disabled?: boolean;
  /** Recommended for server-paginated facets; the Combobox owns the cursor. */
  hasMore?: boolean;
  onLoadMore?: () => void;
  loadingMore?: boolean;
  loadingMoreLabel?: string;
  className?: string;
}
