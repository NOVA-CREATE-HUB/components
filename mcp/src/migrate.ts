import { catalogValue } from "./catalogValue.js";
// Codemod for the 2.3 layout shell. AST-driven; TypeScript is resolved from
// the app being migrated rather than bundled.
import { access, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { pathToFileURL } from "node:url";

// The slice of the compiler API this codemod calls, declared locally so the
// published CLI takes no build-time dependency on TypeScript's types.

export interface TsNode {
  kind?: number;
  expression?: TsNode;
  name?: TsNode;
  getStart(source?: TsSourceFile): number;
  getEnd(): number;
  getFullStart(): number;
  getText(source?: TsSourceFile): string;
  parent?: TsNode;
}

/** `{ logo, title = "Acme" }` in a component's parameter list. */
interface TsBindingElement extends TsNode {
  name: TsNode;
}

interface TsObjectBindingPattern extends TsNode {
  elements: readonly TsBindingElement[];
}

interface TsPropertySignature extends TsNode {
  name: TsNode;
}

interface TsInterfaceDeclaration extends TsNode {
  name: TsIdentifier;
  members: readonly TsNode[];
}

interface TsParameter extends TsNode {
  name: TsNode;
  type?: TsNode;
}

interface TsTypeReference extends TsNode {
  typeName: TsNode;
}

export interface TsJsxExpression extends TsNode {
  expression?: TsNode;
}

interface TsObjectLiteral extends TsNode {
  properties: readonly TsNode[];
}

interface TsPropertyAssignment extends TsNode {
  name: TsNode;
  initializer: TsNode;
}

interface TsCommentRange {
  pos: number;
  end: number;
}

export interface TsIdentifier extends TsNode {
  text: string;
}

export interface TsStringLiteral extends TsNode {
  text: string;
}

export interface TsJsxAttribute extends TsNode {
  name: TsNode;
  initializer?: TsNode;
}

export interface TsJsxAttributes extends TsNode {
  properties: readonly TsNode[];
}

export interface TsJsxElement extends TsNode {
  tagName: TsNode;
  attributes: TsJsxAttributes;
}

export interface TsJsxElementWithChildren extends TsNode {
  openingElement: TsJsxElement;
  children: readonly TsNode[];
}

interface TsImportSpecifier extends TsNode {
  name: TsIdentifier;
  propertyName?: TsIdentifier;
}

export interface TsNamedImports extends TsNode {
  elements: readonly TsImportSpecifier[];
}

export interface TsImportDeclaration extends TsNode {
  moduleSpecifier: TsNode;
  importClause?: { name?: TsIdentifier; namedBindings?: TsNode };
}

export interface TsSourceFile extends TsNode {
  statements: readonly TsNode[];
  getLineAndCharacterOfPosition(position: number): { line: number };
}

export interface TsApi {
  createSourceFile(
    fileName: string,
    text: string,
    target: number,
    setParentNodes: boolean,
    scriptKind: number,
  ): TsSourceFile;
  forEachChild(node: TsNode, visit: (child: TsNode) => void): void;
  ScriptTarget: { Latest: number };
  ScriptKind: { TSX: number; TS: number };
  SyntaxKind: { JsxFragment: number };
  isIdentifier(node: TsNode): node is TsIdentifier;
  isImportDeclaration(node: TsNode): node is TsImportDeclaration;
  isJsxAttribute(node: TsNode): node is TsJsxAttribute;
  isJsxOpeningElement(node: TsNode): node is TsJsxElement;
  isJsxSelfClosingElement(node: TsNode): node is TsJsxElement;
  isNamedImports(node: TsNode): node is TsNamedImports;
  isNamespaceImport(node: TsNode): boolean;
  isStringLiteral(node: TsNode): node is TsStringLiteral;
  isJsxElement(node: TsNode): node is TsJsxElementWithChildren;
  isJsxText(node: TsNode): node is TsNode;
  isJsxExpression(node: TsNode): node is TsJsxExpression;
  isBindingElement(node: TsNode): node is TsBindingElement;
  isObjectBindingPattern(node: TsNode): node is TsObjectBindingPattern;
  isPropertySignature(node: TsNode): node is TsPropertySignature;
  isInterfaceDeclaration(node: TsNode): node is TsInterfaceDeclaration;
  isParameter(node: TsNode): node is TsParameter;
  isTypeReferenceNode(node: TsNode): node is TsTypeReference;
  isObjectLiteralExpression(node: TsNode): node is TsObjectLiteral;
  isPropertyAssignment(node: TsNode): node is TsPropertyAssignment;
  getLeadingCommentRanges(
    text: string,
    position: number,
  ): TsCommentRange[] | undefined;
}

export const LIBRARY = "@nova-create-hub/components";

export const LIBRARY_NAMES = [LIBRARY];

export function isLibraryImport(name: string): boolean {
  return LIBRARY_NAMES.includes(name);
}

// `.ts` is scanned too: renamed exports and the BadgeVariant/ModalSize types live there.
const SOURCE_EXTENSIONS = new Set([".tsx", ".jsx", ".ts"]);

/** A `.ts` file parses as TS, so `<T>(x) => x` is a generic and not a JSX tag. */
function scriptKindFor(ts: TsApi, filePath: string): number {
  return filePath.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.TSX;
}

const SKIP_DIRECTORIES = new Set([
  ".cache",
  ".git",
  ".next",
  ".nuxt",
  ".output",
  ".turbo",
  "build",
  "coverage",
  "dist",
  "node_modules",
  "out",
  "storybook-static",
]);

/** Components whose variants this codemod knows how to move. */
const TRACKED = new Set([
  "AppLayout",
  "AppHeader",
  "Sidebar",
  "MetricCard",
  "Table",
  "TableContent",
  "ProfilePopover",
]);

/**
 * Children the shell's header is expected to carry. The header lost its
 * branding to the rail, so it gets a search field in that place, and the
 * actions group gets a notifications bell if it has none.
 */
const HEADER_INSERTS = [
  {
    parent: "AppHeaderActions",
    child: "AppHeaderNotifications",
    markup: "<AppHeaderNotifications />",
    note: "AppHeaderNotifications added. Pass your notification items as children and drive `loading` from your query.",
  },
] as const;

/** Exports renamed outright, at every reference to the same binding. */
interface ExportRename {
  to: string;
  /** Attribute renames applied to JSX elements of this component. */
  props?: Record<string, string>;
  /** Attributes that no longer do anything and are dropped. */
  dropProps?: string[];
  /** Printed once per rewritten element, for behaviour the rename can't carry. */
  note?: string;
}

const EXPORT_RENAMES = {
  // Migration guide section 1
  AppHeaderProfile: {
    to: "ProfilePopover",
    props: {
      onProfileClick: "onMyProfile",
      onSettingsClick: "onAccountSettings",
      onHelpClick: "onHelpAndSupport",
    },
    dropProps: ["headerAction"],
    note:
      "ProfilePopover confirms before signing out. Pass noConfirmSignOut to keep the old " +
      "fire-immediately behaviour.",
  },
  // 2.4: the page-level notice becomes the Banner. heading/subtext carry the
  // copy, the accent bar carries the colour, the close button is its own action.
  Notice: {
    to: "Banner",
    props: { title: "heading" },
    dropProps: ["leftBorder", "dashed", "icon", "color"],
    note:
      "Banner renders variant colours through its status icon and border or tint. leftBorder/dashed/" +
      "icon/color have no equivalent - pick the closest variant instead. Children moved to " +
      "subtext; the dismiss button renders only when onClose is passed.",
  },
  // Migration guide section 9, the JS half of the nova -> nova rename. The CSS
  // half is a permanent alias and is deliberately left alone.
  novaTheme: { to: "novaTheme" },
  NovaTheme: { to: "NovaTheme" },
  NovaThemeConfig: { to: "NovaThemeConfig" },
  NovaComponentThemeConfig: { to: "NovaComponentThemeConfig" },
  NovaComponentThemeOverrides: { to: "NovaComponentThemeOverrides" },
  ResolvedNovaTheme: { to: "ResolvedNovaTheme" },
  NovaColorValue: { to: "NovaColorValue" },
  NovaComponentTokenMap: { to: "NovaComponentTokenMap" },
  NovaGlobalTokens: { to: "NovaGlobalTokens" },
  NovaLengthValue: { to: "NovaLengthValue" },
  NovaOpacityValue: { to: "NovaOpacityValue" },
  NovaShadowValue: { to: "NovaShadowValue" },
  NovaStringValue: { to: "NovaStringValue" },
  NovaZIndexValue: { to: "NovaZIndexValue" },
};

/**
 * Elements the shell no longer declares in the app. `SidebarFooter` is rendered
 * by the rail itself, and branding moved from the header onto that rail, so
 * both are deleted outright rather than rewritten.
 */
/** Branding props captured from the header, to re-emit on the rail. */
let capturedBranding: string | null = null;

/**
 * The rail's title text, captured from a 2.3 `SidebarBrand`'s title span and
 * re-emitted as the 2.4 header's system title (the title left the rail).
 */
let capturedSidebarTitle: string | null = null;

/** Pages spotted with multiple MetricCards, hero-banner candidates for the AI to triage. */
let heroCandidates: string[] = [];

/**
 * Props retired with the header branding, as component name -> prop names.
 * A shell that took `logo`/`title`/`subtitle` only to feed `AppHeaderBranding`
 * is left holding dead parameters once that element goes, which fails a
 * `noUnusedLocals` build. The declaring file drops the binding and its
 * interface member; every call site then drops the matching attribute.
 */
const retiredProps = new Map<string, Set<string>>();

const REMOVED_ELEMENTS = {
  SidebarFooter:
    "SidebarFooter removed: the 2.4 brand rail has no footer slot and renders no wordmark. " +
    "Anything the app put in that footer (a user card, a version line) has no 2.4 home there: " +
    "move it to the header's ProfilePopover, or drop it deliberately.",
  AppHeaderBranding:
    "AppHeaderBranding removed: branding belongs at the top of the rail now. Add a SidebarHeader " +
    "with your logo and title if the rail does not have one.",
};

/** Exports removed from the library, deleted from the JSX in every mode. */
const RETIRED_ELEMENTS = {
  ModalOverlay:
    "ModalOverlay removed in 2.6: ModalContent draws its own overlay. Move any className it " +
    "carried to ModalContent's classNames.overlay.",
  AppBreadcrumb:
    "AppBreadcrumb removed in 2.0.0: AppLayout renders the breadcrumbs. Set them from each page " +
    "with useBreadcrumbs().",
};

/** 2.6 modal sizes: the 2.4 names, as the size each one now draws. */
const MODAL_SIZES = {
  sm: "default",
  md: "default",
  lg: "default",
  xl: "wide",
  "2xl": "wide",
  full: "max",
};

/**
 * Attribute migrations on components that keep their name: literal values
 * renamed, and props dropped with the reason printed beside the change.
 */
interface PropMigration {
  /** Literal attribute values to rename, as attribute -> old value -> new value. */
  values?: Record<string, Record<string, string>>;
  /** Attributes to delete, as attribute -> the note printed beside the change. */
  drop?: Record<string, string>;
  /** Attributes to delete only when their literal value is one of `values`. */
  dropValues?: Record<string, { values: string[]; note: string }>;
  /** Attributes that need a hand edit, as attribute -> the note. Left in place. */
  advise?: Record<string, string>;
  /** Attributes that take text only now, as attribute -> the note printed when one holds markup. */
  adviseMarkup?: Record<string, string>;
  /** Printed once per file when the element takes spread props: a wrapper whose callers need the change. */
  adviseSpread?: string;
  /** Printed when the element has JSX children, which the component no longer takes. */
  adviseChildren?: string;
  /** Attributes whose absence changes behaviour, as attribute -> the note. */
  adviseMissing?: Record<string, string>;
  /** Printed once per file at the first element, for a behaviour change with no prop. */
  adviseUse?: string;
  /** Attributes now required, added with this literal value when missing. */
  require?: Record<string, string>;
}

/** 2.4.6 popup sizes: every popup is one width, so each old size is the default. */
const POPUP_SIZES = { xs: "default", sm: "default", md: "default", lg: "default", xl: "default" };

/** 2.4.6 chip colours: the six named variants, as the old name each one replaces. */
const BADGE_VARIANTS = {
  default: "neutral",
  outline: "neutral",
  primary: "brand",
  navy: "brand",
  warning: "amber",
  error: "fail",
};


/** Modal placement props: a modal is centred, so these never applied. */
const MODAL_PLACEMENT = Object.fromEntries(
  [
    "side",
    "align",
    "sideOffset",
    "alignOffset",
    "collisionPadding",
    "avoidCollisions",
    "sticky",
    "hideWhenDetached",
    "arrowPadding",
    "collisionBoundary",
  ].map((name) => [name, `${name} removed in 2.6: a modal is centred, so placement props never applied.`]),
);

/** The theme toggle left the profile menu for the accessibility panel. */
const PROFILE_THEME_DROP = {
  hideThemeAction:
    "hideThemeAction removed: the profile menu has no theme toggle. Light and dark are switched " +
    "in the header's accessibility panel (AppHeaderAccessibility; pass hideAppearance there for " +
    "a pinned theme).",
  themeAction:
    "themeAction removed: the profile menu has no theme toggle. Light and dark are switched in " +
    "the header's accessibility panel (AppHeaderAccessibility).",
};

const PROFILE_VARIANTS = { variant: { basic: "full" } };

const CARD_LOADING =
  "removed in 2.3: a Card no longer swaps its children for a loader. Put the loading state on the " +
  "component inside it (TableContent loading, MetricCard loading, ...). Migration guide, " +
  '"Removals the codemod does not cover".';

// NOVA CREATE HUB Kit standards with a mechanical fix (rules card-library-default,
// tabs-library-default, destructive-button-variant, metric-card-no-icon).
const CARD_BORDERED =
  'Card bordered removed (NOVA CREATE HUB Kit standard card-library-default): a card is the library default, ' +
  'borderless on its shadow, or variant="panel" on a white page.';

const STANDARD_MIGRATIONS = {
  Card: {
    drop: { bordered: CARD_BORDERED },
    dropValues: { variant: { values: ["bordered"], note: CARD_BORDERED } },
  },
  Tabs: {
    drop: {
      variant:
        "Tabs variant removed (NOVA CREATE HUB Kit standard tabs-library-default): the library default, " +
        "flat-primary, is the standard tab strip.",
    },
  },
  Button: { values: { variant: { destructive: "primary-destructive" } } },
  MetricCard: {
    drop: {
      icon:
        "MetricCard icon removed (NOVA CREATE HUB Kit standard metric-card-no-icon): a metric is label, value " +
        "and caption.",
    },
  },
} satisfies Record<string, PropMigration>;

/** One component's breaking-change migration, plus its standards unless --preserve pins the old look. */
function migrationFor(component: string, preserve: boolean): PropMigration | undefined {
  const breaking: PropMigration | undefined = catalogValue(PROP_MIGRATIONS, component);
  const standard: PropMigration | undefined = preserve ? undefined : catalogValue(STANDARD_MIGRATIONS, component);

  if (!breaking || !standard) return breaking ?? standard;

  return {
    ...breaking,
    values: { ...breaking.values, ...standard.values },
    drop: { ...breaking.drop, ...standard.drop },
    dropValues: { ...breaking.dropValues, ...standard.dropValues },
  };
}

const MODAL_SPREAD =
  "This component forwards props into the library modal, so it is a wrapper: callers passing size " +
  "sm, md, lg, xl, 2xl or full must pass default, wide or max (2.6).";

const BANNER_SPREAD =
  "This component forwards props into Banner, so it is a wrapper: callers must pass text only in " +
  "heading and subtext, with no children; buttons go in actions.";

const PROP_MIGRATIONS = {
  Modal: {
    adviseSpread: MODAL_SPREAD,
    values: { size: MODAL_SIZES },
    drop: {
      preferOlderVersion: "preferOlderVersion removed in 2.5.1: there is one Modal.",
      modal: "modal removed in 2.6: every Modal is modal.",
    },
    advise: {
      trigger:
        "Modal's trigger prop is removed (2.5.1). Render the opener outside the Modal and drive it " +
        "with open and onOpenChange.",
    },
  },
  ModalContent: {
    adviseSpread: MODAL_SPREAD,
    values: { size: MODAL_SIZES },
    drop: {
      returnFocusTo:
        "returnFocusTo removed in 2.6: focus returns to whatever had it when the modal opened. " +
        "For another target, call event.preventDefault() in onCloseAutoFocus and focus it there.",
      ...MODAL_PLACEMENT,
    },
  },
  ModalFooter: {
    drop: { layout: "ModalFooter layout removed in 2.6: the footer is always one row of equal-width buttons." },
  },
  BulkImportModal: { values: { size: MODAL_SIZES } },
  RecordPreview: { values: { size: MODAL_SIZES } },
  Popup: { values: { size: POPUP_SIZES } },
  PopupContent: { values: { size: POPUP_SIZES } },
  ConfirmPopup: {
    drop: { size: "ConfirmPopup size removed in 2.4.6: every confirm popup is one width (--nova-popup-width)." },
  },
  Badge: {
    adviseSpread:
      "This component forwards props into Badge, so it is a wrapper: callers must pass neutral, brand, " +
      "success, fail, info or amber (2.4.6).",
    values: { variant: BADGE_VARIANTS },
    drop: {
      size: "Badge size removed: every chip is one size (20px).",
      color: "Badge color removed in 2.4.6: a chip's colour comes from its variant only.",
      style:
        "Badge style removed in 2.4.6: custom chip colours are gone. Pick the variant that carries " +
        "the meaning (neutral, brand, success, fail, info, amber).",
    },
    require: { variant: "neutral" },
  },
  LoginScreen: {
    drop: {
      variant: "LoginScreen variant removed: the split layout is the only layout (2.4.6).",
      logo: "LoginScreen logo removed in 2.4.6: the NOVA CREATE HUB mark is fixed.",
      logoSrc: "LoginScreen logoSrc removed in 2.4.6: the NOVA CREATE HUB mark is fixed.",
      logoAlt: "LoginScreen logoAlt removed in 2.4.6: the NOVA CREATE HUB mark is fixed.",
      brand: "LoginScreen brand removed in 2.4.6: the split panel carries the NOVA CREATE HUB brand.",
    },
  },
  ProfilePopover: { values: PROFILE_VARIANTS, drop: PROFILE_THEME_DROP },
  // Renamed to ProfilePopover by EXPORT_RENAMES; the props follow the new name.
  AppHeaderProfile: { values: PROFILE_VARIANTS, drop: PROFILE_THEME_DROP },
  HeroBanner: {
    drop: { role: "HeroBanner role removed in 2.4.4: the banner shows a name only." },
  },
  Launchpad: {
    adviseChildren:
      "Launchpad no longer takes children (2.4.4): the RoleSelect footer is gone. Move the " +
      "RoleSelect into ProfilePopover's children, in the header.",
  },
  // Renamed to Banner by EXPORT_RENAMES; a wrapper around it needs the same note.
  Notice: { adviseSpread: BANNER_SPREAD },
  Banner: {
    adviseSpread: BANNER_SPREAD,
    advise: {
      action:
        "Banner action is now actions: pass one or more Buttons, primary last.",
    },
    adviseChildren:
      "Banner no longer takes children (2.4.6). Move the text into subtext, and any button into " +
      "actions.",
    adviseMarkup: {
      heading: "Banner heading takes text only (2.4.6). Keep the words here and move any button into actions.",
      subtext: "Banner subtext takes text only (2.4.6). Keep the words here and move any button into actions.",
    },
  },
  Card: {
    drop: {
      loading: `Card loading ${CARD_LOADING}`,
      loadingLabel: `Card loadingLabel ${CARD_LOADING}`,
      loadingMinHeight: `Card loadingMinHeight ${CARD_LOADING}`,
    },
    advise: {
      header:
        "Card's header prop is removed (2.0.0). Render <CardHeader><CardTitle>...</CardTitle>" +
        "<CardActions>...</CardActions></CardHeader> as the card's first child.",
    },
  },
  PhoneNumberInput: {
    adviseMissing: {
      defaultCountry:
        'PhoneNumberInput now defaults to Ghana (defaultCountry="GH", was "US" before 2.4.4). ' +
        'Pass defaultCountry="US" only if this field should keep the old default.',
    },
  },
  ErrorScreen: {
    adviseUse:
      'ErrorScreen is no longer role="alert" (2.4.4). A test that queries getByRole("alert") for it ' +
      "should query the region by its heading.",
  },
  AppHeaderNotifications: {
    adviseUse:
      'AppHeaderNotifications tabs are now All and Unread (were New and History), and the default ' +
      'title is "All notifications" (2.4.4). Update tests or copy that name the old tabs.',
  },
} satisfies Record<string, PropMigration>;

/** Advisories reported from the JSX element, so attributes can be inspected. */
const JSX_ADVISORY = new Set([
  "AppSwitcher",
  "CountrySelector",
  "NetworkOperator",
  "TableContent",
]);

/** Migrations needing a human decision. Reported, never rewritten. */
const ADVISORY = {
  AppSwitcher:
    "AppSwitcher is deprecated in favour of Launchpad, and is not a drop-in replacement " +
    "(icons become SystemLaunchpadIcon/LaunchpadIconTile, the grid is a fixed 3x3, there is no " +
    "maxItems/columns/footer). Its maxItems also now defaults to 6, so a grid of more than six " +
    "apps needs maxItems set. Migration guide sections 2, 3 and 6.",
  CountrySelector:
    "CountrySelector is deprecated. Use Combobox with options built from your country data, or " +
    "PhoneNumberInput's built-in picker for phone entry. Migration guide section 7.",
  NetworkOperator:
    "NetworkOperator is deprecated. Use Combobox with options built from the same list, mapping " +
    "each `image` to the option's `icon`. Migration guide section 8.",
  TableContent:
    "A selectable TableContent with no rowActions no longer renders the empty kebab column. If " +
    "you relied on the Select/Deselect entry there, add an explicit row action. Migration guide " +
    "section 4.",
  BadgeVariant:
    "BadgeVariant is neutral, brand, success, fail, info or amber. Values typed with it map " +
    "default and outline to neutral, primary and navy to brand, warning to amber and error to fail.",
  ModalSize:
    "ModalSize is default, wide or max (2.6). Values typed with it map sm, md and lg to default, xl " +
    "and 2xl to wide, and full to max.",
  validateMappedRows:
    "validateMappedRows now takes files as Record<number, Record<string, File[]>>, a list per " +
    "field (2.5.1). Wrap a single file as [file].",
  validateBatch:
    "validateBatch now takes files as Record<number, Record<string, File[]>>, a list per field " +
    "(2.5.1). Wrap a single file as [file].",
  parseCsvText:
    "parseCsvText now returns Promise<string[][]> (2.4.4). Await it.",
  LogoLoader:
    "LogoLoader was removed in 2.3. Use the loading state of the component that owns the region " +
    "(TableContent, MetricCard, Launchpad, ProfilePopover, SidebarLink); a route or boot loader " +
    "is the app's own.",
  ModalTrigger:
    "ModalTrigger was removed in 2.5.1. Render the opener outside the Modal and drive it with " +
    "open and onOpenChange.",
  ModalAnchor: "ModalAnchor was removed in 2.6: a modal is centred and anchors to nothing. Delete it.",
  ModalDeprecatedPlacement: "ModalDeprecatedPlacement was removed in 2.6 with the placement props. Delete it.",
  DashboardPageNotices:
    "DashboardPageNotices is removed: a dashboard has one notice, passed as DashboardPage notice.",
  novaTheme:
    "Token overrides need a per-token decision: some are deliberate brand choices, others only " +
    "existed to match the pre-rebrand defaults. Review each one rather than dropping the call. " +
    "Migration guide section 5.",
};

export interface MigrateOptions {
  /** Directory to walk. Defaults to the working directory. */
  root: string;
  /** Apply the edits. When false the run only reports what it would do. */
  write: boolean;
  /**
   * Pin the pre-2.3 appearance instead of adopting the new shell: AppLayout
   * goes to `panel`, and the brand-coloured header moves to `primary`.
   */
  preserve: boolean;
}

export interface MigrateChange {
  file: string;
  line: number;
  component: string;
  description: string;
}

export interface MigrateNote {
  file: string;
  line: number;
  message: string;
}

export interface MigrateResult {
  filesScanned: number;
  filesChanged: number;
  changes: MigrateChange[];
  notes: MigrateNote[];
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

function isWhitespace(character: string): boolean {
  return (
    character === " " ||
    character === "\t" ||
    character === "\n" ||
    character === "\r"
  );
}

/** What a tracked element's `variant` should become, or null to leave it be. */
type VariantTarget = { kind: "set"; value: string } | { kind: "remove" } | null;

function adoptTarget(component: string, current: string | null): VariantTarget {
  if (component === "AppHeader") {
    // `plain` keeps its name and changes meaning, so it needs no edit.
    if (current === null || current === "default") {
      return { kind: "set", value: "plain" };
    }

    return null;
  }

  if (component === "Sidebar") {
    // 2.4: every brand-coloured rail becomes the brand variant. An unset
    // sidebar is the panel surface, which is reported instead.
    if (current === "primary" || current === "plain") {
      return { kind: "set", value: "brand" };
    }

    return null;
  }

  if (component === "MetricCard") {
    // NOVA CREATE HUB Kit standard metric-card-variant-soft: every metric card is soft.
    if (current === null || current === "default" || current === "outline" || current === "bordered") {
      return { kind: "set", value: "soft" };
    }

    return null;
  }

  if (component === "ProfilePopover") {
    // The rail no longer carries an identity block, so the header's trigger
    // is the expanded one rather than the bare avatar.
    if (current === "avatar") return { kind: "set", value: "full" };

    return null;
  }

  if (component === "Table") {
    if (current === null) return { kind: "set", value: "soft" };

    return null;
  }

  if (component === "TableContent") {
    // An unset TableContent may not be in a soft Table, so it is reported.
    if (current === "panel") return { kind: "set", value: "soft" };

    return null;
  }

  // `variant="default"` is redundant now, and `stacked` moves to the shell:
  // its full-width brand bar is what 2.3 replaces with the rail.
  if (current === "default" || current === "stacked") return { kind: "remove" };

  return null;
}

function preserveTarget(
  component: string,
  current: string | null,
): VariantTarget {
  if (component === "AppLayout") {
    if (current === null || current === "default") {
      return { kind: "set", value: "panel" };
    }

    return null;
  }

  if (component === "AppHeader" && current === "plain") {
    return { kind: "set", value: "primary" };
  }

  return null;
}

function describe(
  component: string,
  current: string | null,
  target: Exclude<VariantTarget, null>,
): string {
  const before = current === null ? "no variant" : `variant="${current}"`;
  const after = target.kind === "remove" ? "no variant" : `variant="${target.value}"`;

  return `${component}: ${before} -> ${after}`;
}

/**
 * Loads the compiler API from the app being migrated. Enters through
 * `lib/typescript.js` by absolute path: TypeScript 7's export map points `.` at
 * a version stub, while `lib/typescript.js` is the classic API in both 5.x and 7.x.
 */
export async function loadTypeScript(root: string): Promise<TsApi> {
  const requireFrom = createRequire(path.join(root, "package.json"));
  let packageJsonPath: string;

  try {
    packageJsonPath = requireFrom.resolve("typescript/package.json");
  } catch {
    throw new Error(
      "`novaui migrate` parses your JSX with the TypeScript compiler, and no `typescript` " +
        `was resolvable from ${root}. Install it (npm i -D typescript) and re-run.`,
    );
  }

  const classicApi = path.join(path.dirname(packageJsonPath), "lib", "typescript.js");

  try {
    await access(classicApi);
  } catch {
    throw new Error(
      `Found typescript at ${packageJsonPath} but no lib/typescript.js inside it, ` +
        "so the parser this codemod needs is missing. Report this with your typescript version.",
    );
  }

  // SAFETY: this resolved file is TypeScript's classic CommonJS API, exposed as default by dynamic import.
  const loaded = (await import(pathToFileURL(classicApi).href)) as {
    default?: TsApi;
  };

  // SAFETY: TsApi describes the compiler API loaded from TypeScript; its parser export is checked below.
  const api = (loaded.default ?? loaded) as TsApi;

  if (!(api.createSourceFile instanceof Function)) {
    throw new Error(
      `The typescript at ${packageJsonPath} did not expose createSourceFile.`,
    );
  }

  return api;
}

export async function collectSourceFiles(root: string): Promise<string[]> {
  const found: string[] = [];

  async function walk(dir: string): Promise<void> {
    let entries;

    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }

    for (const entry of entries) {
      const full = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        if (SKIP_DIRECTORIES.has(entry.name)) continue;
        await walk(full);
      } else if (
        entry.isFile() &&
        SOURCE_EXTENSIONS.has(path.extname(entry.name)) &&
        !entry.name.endsWith(".d.ts")
      ) {
        found.push(full);
      }
    }
  }

  const rootStat = await stat(root);

  if (rootStat.isFile()) return [root];
  await walk(root);

  return found.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

interface ImportSpecifierRef {
  /** The specifier node, for its own text range. */
  node: TsNode;
  /** Its siblings, so a removal can eat the right comma. */
  siblings: readonly TsNode[];
  index: number;
}

interface LibraryImports {
  /** Local name -> its import specifier, for removing one that goes unused. */
  specifiers: Map<string, ImportSpecifierRef>;
  /** Local JSX name -> exported name, for the components this codemod tracks. */
  locals: Map<string, string>;
  /** Every name imported from the library, by its exported name. */
  imported: Set<string>;
  /** Local name -> exported name, for everything imported from the library. */
  localToExported: Map<string, string>;
  namespaceImport: TsNode | null;
}

/** Anything not imported from the library is left alone. */
function collectLibraryImports(ts: TsApi, source: TsSourceFile): LibraryImports {
  const locals = new Map<string, string>();
  const imported = new Set<string>();
  const localToExported = new Map<string, string>();
  const specifiers = new Map<string, ImportSpecifierRef>();
  let namespaceImport: TsNode | null = null;

  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;

    if (!ts.isStringLiteral(statement.moduleSpecifier)) continue;

    if (!isLibraryImport(statement.moduleSpecifier.text)) continue;

    const bindings = statement.importClause?.namedBindings;

    if (!bindings) continue;

    if (ts.isNamespaceImport(bindings)) {
      namespaceImport = bindings;
      continue;
    }

    if (!ts.isNamedImports(bindings)) continue;
    bindings.elements.forEach((element, index) => {
      const exported = (element.propertyName ?? element.name).text;
      imported.add(exported);
      localToExported.set(element.name.text, exported);
      specifiers.set(element.name.text, {
        node: element,
        siblings: bindings.elements,
        index,
      });

      if (TRACKED.has(exported)) locals.set(element.name.text, exported);
    });
  }

  return { locals, imported, localToExported, specifiers, namespaceImport };
}

function findVariantAttribute(
  ts: TsApi,
  attributes: TsJsxAttributes,
): TsJsxAttribute | null {
  for (const property of attributes.properties) {
    if (!ts.isJsxAttribute(property)) continue;

    if (property.name.getText() === "variant") return property;
  }

  return null;
}

function elementTagName(ts: TsApi, node: TsNode): string | null {
  if (!ts.isJsxElement(node) && !ts.isJsxSelfClosingElement(node)) return null;

  const tag = ts.isJsxElement(node)
    ? (node).openingElement.tagName
    : (node).tagName;

  return ts.isIdentifier(tag) ? (tag).text : null;
}

function jsxAttributes(ts: TsApi, attributes: TsJsxAttributes): TsJsxAttribute[] {
  return attributes.properties.filter((property) =>
    ts.isJsxAttribute(property),
  );
}

function hasAttribute(attributes: TsJsxAttribute[], name: string): boolean {
  return attributes.some((attribute) => attribute.name.getText() === name);
}

/**
 * The display title inside a 2.3 SidebarBrand: the text of the child span
 * carrying the `nova-sidebar__header-title` class, else the first direct
 * non-whitespace text.
 */
function extractBrandTitle(
  ts: TsApi,
  source: TsSourceFile,
  element: TsJsxElementWithChildren,
): string | null {
  for (const child of element.children) {
    if (!ts.isJsxElement(child)) continue;

    const className = jsxAttributes(ts, child.openingElement.attributes).find(
      (attribute) => attribute.name.getText() === "className",
    );

    const value = className?.initializer?.getText(source) ?? "";

    if (value.includes("header-title")) {
      const text = child.children
        .map((grandChild) => grandChild.getText(source))
        .join("")
        .trim();

      if (text) return text;
    }
  }

  for (const child of element.children) {
    if (ts.isJsxText(child)) {
      const trimmed = child.getText(source).trim();

      if (trimmed) return trimmed;
    }
  }

  return null;
}

/** Notice variants and their Banner equivalents. */
/** Whether a node holds JSX anywhere inside it. */
function holdsJsx(ts: TsApi, node: TsNode): boolean {
  let found = ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || node.kind === ts.SyntaxKind.JsxFragment;

  if (!found) ts.forEachChild(node, (child) => {
    found ||= holdsJsx(ts, child);
  });

  return found;
}

/**
 * JSX children as the text a string prop takes (Banner heading and subtext,
 * 2.4.6): a string literal for plain text, or a lone `{expr}` passed as is so
 * the compiler checks it is a string. Null for markup or a text and expression
 * mix, since a template literal would print a ReactNode as "[object Object]".
 */
function childrenAsText(ts: TsApi, source: TsSourceFile, children: readonly TsNode[]): string | null {
  const texts: string[] = [];
  const expressions: string[] = [];

  for (const child of children) {
    if (ts.isJsxExpression(child)) {
      if (!child.expression) continue;

      if (holdsJsx(ts, child.expression)) return null;
      expressions.push(child.expression.getText(source));
    } else if (ts.isJsxText(child)) {
      // The guard types JsxText as a plain TsNode, which narrows `child` to never here.
      const textNode: TsNode = children[children.indexOf(child)];
      const text = textNode.getText(source).replace(/\s+/g, " ");

      if (text.trim() !== "") texts.push(text);
    } else {
      return null;
    }
  }

  if (expressions.length === 0 && texts.length > 0) {
    const text = texts.join("").trim();

    // A JSX attribute string has no escapes, so a quote or backslash goes in an expression.
    return /["\\]/.test(text) ? `{${JSON.stringify(text)}}` : `"${text}"`;
  }

  if (expressions.length === 1 && texts.length === 0) return `{${expressions[0]}}`;

  return null;
}

const NOTICE_VARIANTS = {
  default: "info",
  info: "info",
  success: "success",
  warning: "warning",
  error: "danger",
};

/**
 * A node's start, reaching back over a comment written on its own line above,
 * then to the start of the line when nothing else shares it. Deliberately
 * never reaches back past the previous node: spans that overlap would corrupt
 * each other when two neighbours are deleted in the same run.
 */
function startWithComments(
  ts: TsApi,
  text: string,
  source: TsSourceFile,
  node: TsNode,
): number {
  let start = node.getStart(source);
  const ranges = ts.getLeadingCommentRanges(text, node.getFullStart());

  if (ranges && ranges.length > 0) {
    const first = ranges[0].pos;
    const commentLine = text.lastIndexOf("\n", first - 1) + 1;

    if (text.slice(commentLine, first).trim() === "") start = first;
  }

  const lineStart = text.lastIndexOf("\n", start - 1) + 1;

  return text.slice(lineStart, start).trim() === "" ? lineStart : start;
}

/**
 * Folds deletions that overlap into one span. Two neighbours removed in the
 * same run can each reach for the whitespace between them; applying both
 * back-to-front would then cut into text the other already claimed and eat a
 * live character. Deletions absorb each other; a replacement wins its span.
 */
/**
 * Apply order: back to front so offsets stay valid. At one start, the longer
 * edit goes first, so an insert there lands before the text a replacement wrote.
 */
function backToFront(a: Edit, b: Edit): number {
  return b.start - a.start || b.end - a.end;
}

function mergeOverlaps(edits: Edit[]): Edit[] {
  const sorted = [...edits].sort((a, b) => a.start - b.start || a.end - b.end);
  const merged: Edit[] = [];

  for (const edit of sorted) {
    const previous = merged[merged.length - 1];

    if (!previous || edit.start >= previous.end) {
      merged.push({ ...edit });
      continue;
    }

    if (previous.text === "" && edit.text === "") {
      previous.end = Math.max(previous.end, edit.end);
      continue;
    }

    // A rewrite nested inside a deletion is moot: the text is going anyway.
    if (previous.text === "" && previous.end >= edit.end) continue;
    merged.push({ ...edit });
  }

  return merged;
}

/** Extends an end position past a trailing comma and the rest of the line. */
function endOfLine(text: string, end: number): number {
  let cursor = end;

  if (text[cursor] === "," || text[cursor] === ";") cursor += 1;

  while (cursor < text.length && (text[cursor] === " " || text[cursor] === "\t")) {
    cursor += 1;
  }

  return text[cursor] === "\n" ? cursor + 1 : cursor;
}

/**
 * Deletes one entry from a comma-separated list without leaving a stray comma
 * or the comment that introduced it.
 */
function spanWithSeparators(
  ts: TsApi,
  text: string,
  source: TsSourceFile,
  node: TsNode,
  siblings: readonly TsNode[],
): Edit {
  const index = siblings.indexOf(node);
  const start = startWithComments(ts, text, source, node);
  const end = endOfLine(text, node.getEnd());

  // Last in the list and no trailing comma: the comma now ending the list
  // belongs to the predecessor and has to go with it.
  if (index === siblings.length - 1 && index > 0 && text[node.getEnd()] !== ",") {
    const previous = siblings[index - 1];

    if (text[previous.getEnd()] === ",") {
      return { start: previous.getEnd(), end, text: "" };
    }
  }

  return { start, end, text: "" };
}

/**
 * Second half of the branding retirement: drops `<Shell logo={...} />`
 * attributes for props the declaring file just deleted. Runs over every source
 * file, since a shell's callers need not import the library themselves.
 */
function retireCallSites(
  ts: TsApi,
  filePath: string,
  text: string,
) {
  if (retiredProps.size === 0) return { text, changes: [] };

  if (![...retiredProps.keys()].some((name) => text.includes(`<${name}`))) {
    return { text, changes: [] };
  }

  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindFor(ts, filePath),
  );

  const changes: MigrateChange[] = [];
  const edits: Edit[] = [];
  const stripped: Array<[number, number]> = [];

  const visit = (node: TsNode): void => {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const element = node;

      if (ts.isIdentifier(element.tagName)) {
        const retired = retiredProps.get((element.tagName).text);

        if (retired) {
          for (const property of element.attributes.properties) {
            if (!ts.isJsxAttribute(property)) continue;
            const attribute = property;
            const name = attribute.name.getText(source);

            if (!retired.has(name)) continue;
            edits.push({
              start: startWithComments(ts, text, source, attribute),
              end: endOfLine(text, attribute.getEnd()),
              text: "",
            });
            stripped.push([attribute.getStart(source), attribute.getEnd()]);
            changes.push({
              file: filePath,
              line: source.getLineAndCharacterOfPosition(
                attribute.getStart(source),
              ).line + 1,
              component: (element.tagName).text,
              description: `${name} prop dropped (retired with the header branding)`,
            });
          }
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(source);


  if (edits.length === 0) return { text, changes: [] };
  let next = text;

  for (const edit of mergeOverlaps(edits).sort(backToFront)) {
    next = next.slice(0, edit.start) + edit.text + next.slice(edit.end);
  }

  if (stripped.length > 0) {
    const insideStripped = (position: number) =>
      stripped.some(([start, end]) => position >= start && position < end);

    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement)) continue;

      if (
        ts.isStringLiteral(statement.moduleSpecifier) &&
        isLibraryImport(statement.moduleSpecifier.text)
      ) {
        continue;
      }

      const named = statement.importClause?.namedBindings;

      if (!named || !ts.isNamedImports(named)) continue;

      const importStart = statement.getStart(source);
      const importEnd = statement.getEnd();
      const live = new Set<string>();

      const countReferences = (node: TsNode): void => {
        if (ts.isIdentifier(node)) {
          const position = node.getStart(source);

          if (
            !(position >= importStart && position < importEnd) &&
            !insideStripped(position)
          ) {
            live.add(node.text);
          }
        }

        ts.forEachChild(node, countReferences);
      };

      countReferences(source);

      const dead = named.elements.filter(
        (element) => !live.has(element.name.text),
      );

      if (dead.length === 0) continue;

      if (dead.length === named.elements.length && !statement.importClause?.name) {
        edits.push({
          start: startWithComments(ts, text, source, statement),
          end: endOfLine(text, importEnd),
          text: "",
        });
      } else {
        for (const element of dead) {
          edits.push(spanWithSeparators(ts, text, source, element, named.elements));
        }
      }

      for (const element of dead) {
        changes.push({
          file: filePath,
          line: source.getLineAndCharacterOfPosition(
            element.getStart(source),
          ).line + 1,
          component: element.name.text,
          description: `${element.name.text} import removed (no longer used)`,
        });
      }
    }

    next = text;

    for (const edit of mergeOverlaps(edits).sort(backToFront)) {
      next = next.slice(0, edit.start) + edit.text + next.slice(edit.end);
    }
  }

  return { text: next, changes };
}

function migrateSource(
  ts: TsApi,
  filePath: string,
  text: string,
  options: MigrateOptions,
) {
  const source = ts.createSourceFile(
    filePath,
    text,
    ts.ScriptTarget.Latest,
    true,
    scriptKindFor(ts, filePath),
  );

  const changes: MigrateChange[] = [];
  const notes: MigrateNote[] = [];
  const edits: Edit[] = [];

  const { locals, imported, localToExported, specifiers, namespaceImport } =
    collectLibraryImports(ts, source);

  const opaqueHeaderContent = (parent: TsNode): boolean => {
    if (!ts.isJsxElement(parent)) return false;

    return parent.children.some((child) => {
      if (child.kind === ts.SyntaxKind.JsxFragment) return true;

      if (ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child)) {
        const tag = ts.isJsxElement(child) ? child.openingElement.tagName : child.tagName;

        if (!ts.isIdentifier(tag) || !localToExported.has(tag.text)) return true;

        return opaqueHeaderContent(child);
      }

      return ts.isJsxExpression(child) && child.expression !== undefined;
    });
  };

  const enclosingHeaderIsOpaque = (node: TsNode): boolean => {
    let ancestor = node.parent;

    while (ancestor) {
      if (ts.isJsxElement(ancestor) && ts.isIdentifier(ancestor.openingElement.tagName) &&
        localToExported.get(ancestor.openingElement.tagName.text) === "AppHeader") return opaqueHeaderContent(ancestor);
      ancestor = ancestor.parent;
    }

    return node.parent ? opaqueHeaderContent(node.parent) : false;
  };

  // Skip renames that would collide with a binding already imported here.
  const renames = new Map<string, ExportRename>();

  for (const [from, rename] of Object.entries(EXPORT_RENAMES)) {
    if (!imported.has(from)) continue;

    if (imported.has(rename.to)) continue;
    renames.set(from, rename);
  }

  const renamedLocals = new Map<string, ExportRename>();

  for (const [local, exported] of localToExported) {
    const rename = renames.get(exported);

    if (rename) renamedLocals.set(local, rename);
  }

  const lineOf = (position: number) =>
    source.getLineAndCharacterOfPosition(position).line + 1;

  if (namespaceImport) {
    notes.push({
      file: filePath,
      line: lineOf(namespaceImport.getStart(source)),
      message:
        `${LIBRARY} is imported as a namespace, so its JSX tags cannot be matched by name. ` +
        "Review this file's AppLayout/AppHeader/Sidebar variants by hand.",
    });
  }

  for (const [from, rename] of Object.entries(EXPORT_RENAMES)) {
    if (imported.has(from) && imported.has(rename.to)) {
      notes.push({
        file: filePath,
        line: 1,
        message:
          `Both ${from} and ${rename.to} are imported here, so renaming would collide. ` +
          `Move the ${from} usages over by hand and drop the import.`,
      });
    }
  }

  if (locals.size === 0 && renames.size === 0 && imported.size === 0) {
    return { text, changes, notes };
  }


  const advised = new Set<string>();
  const renameNoted = new Set<string>();
  const jsxUsage = new Map<string, number>();
  const jsxRemoved = new Map<string, number>();
  // Where a missing header child would go: just inside its parent's opening tag.
  const insertPoints = new Map<string, { at: number; indent: string }>();
  const neededImports = new Set<string>();
  // Bindings the deleted branding referenced, and the spans it took with it.
  const brandingRefs = new Set<string>();
  const removedRanges: Array<[number, number]> = [];

  const bump = (counts: Map<string, number>, name: string) =>
    counts.set(name, (counts.get(name) ?? 0) + 1);

  const visit = (node: TsNode): void => {
    // An aliased import only matches its propertyName, so the local name stays.
    if (ts.isIdentifier(node)) {
      const rename = renames.get(node.text);

      if (rename) {
        edits.push({
          start: node.getStart(source),
          end: node.getEnd(),
          text: rename.to,
        });

        if (!renameNoted.has(node.text)) {
          renameNoted.add(node.text);
          changes.push({
            file: filePath,
            line: lineOf(node.getStart(source)),
            component: node.text,
            description: `${node.text} -> ${rename.to}`,
          });

          if (rename.note) {
            notes.push({
              file: filePath,
              line: lineOf(node.getStart(source)),
              message: rename.note,
            });
          }
        }
      }

      // One advisory per kind per file. JSX components are advised from their
      // element below, where the attributes are visible; this covers the rest.
      const exported = localToExported.get(node.text);
      const advice = exported && !JSX_ADVISORY.has(exported) ? catalogValue(ADVISORY, exported) : undefined;

      if (advice && !advised.has(exported!)) {
        advised.add(exported!);
        notes.push({
          file: filePath,
          line: lineOf(node.getStart(source)),
          message: advice,
        });
      }
    }

    // Whole-element deletions, taken from the outermost node so the closing tag
    // and children go with it. Shell removals are adopt mode only, since
    // preserve keeps the old shell; retired exports go in every mode.
    {
      const removable =
        ts.isJsxElement(node)
          ? node.openingElement
          : ts.isJsxSelfClosingElement(node)
            ? node
            : null;

      if (removable && ts.isIdentifier(removable.tagName)) {
        const local = removable.tagName.text;
        const exported = localToExported.get(local);

        const reason = exported
          ? (catalogValue(RETIRED_ELEMENTS, exported) ??
            (options.preserve ? undefined : catalogValue(REMOVED_ELEMENTS, exported)))
          : undefined;

        if (reason) {
          // The header's logo/title/subtitle are exactly what the rail's brand
          // needs, so they travel with the deletion instead of being lost.
          if (exported === "AppHeaderBranding") {
            const carried = removable.attributes.properties
              .filter((property) => ts.isJsxAttribute(property))
              .map((property) => (property))
              .filter((attribute) =>
                ["logo", "title", "subtitle"].includes(attribute.name.getText()),
              )
              // Only string literals travel. `title={title}` names a binding in
              // the header's own scope, which does not exist in the file that
              // renders the rail.
              .filter(
                (attribute) =>
                  attribute.initializer !== undefined &&
                  ts.isStringLiteral(attribute.initializer),
              )
              .map((attribute) => attribute.getText(source));

            if (carried.length > 0) capturedBranding = carried.join(" ");

            // `logo={logo}` names a binding in this file. Note it, so the
            // orphan pass below can retire it once the element is gone.
            for (const property of removable.attributes.properties) {
              if (!ts.isJsxAttribute(property)) continue;
              const initializer = (property).initializer;

              if (!initializer || !ts.isJsxExpression(initializer)) continue;
              const expression = initializer.expression;

              if (expression && ts.isIdentifier(expression)) {
                brandingRefs.add(expression.text);
              }
            }
          }

          // App content parked inside a removed shell element (a footer's own
          // user card, an image, a version line) would vanish silently, so
          // name it in the report.
          if (ts.isJsxElement(node)) {
            const keptChildren = (node).children.filter(
              (child) =>
                ts.isJsxElement(child) ||
                ts.isJsxSelfClosingElement(child) ||
                (ts.isJsxExpression(child) &&
                  (child).expression != null),
            );

            const foreign: string[] = [];

            for (const child of keptChildren) {
              const tag = elementTagName(ts, child);

              if (tag && !localToExported.has(tag)) foreign.push(`<${tag}>`);
            }

            if (foreign.length > 0) {
              notes.push({
                file: filePath,
                line: lineOf(node.getStart(source)),
                message:
                  `${exported} carried app content (${[...new Set(foreign)].join(", ")}). ` +
                  "It was removed with the element: re-home it or confirm the loss.",
              });
            }
          }

          removedRanges.push([node.getStart(source), node.getEnd()]);
          let start = node.getStart(source);

          while (start > 0 && isWhitespace(text[start - 1]) && text[start - 1] !== "\n") {
            start -= 1;
          }

          let end = node.getEnd();

          if (start > 0 && text[start - 1] === "\n" && text[end] === "\n") end += 1;
          edits.push({ start, end, text: "" });
          // Counted as a usage too: this branch returns before the JSX pass
          // that normally tallies them, and the two counts must line up for
          // the import to be recognised as dead.
          bump(jsxUsage, local);
          bump(jsxRemoved, local);
          const line = lineOf(node.getStart(source));
          changes.push({
            file: filePath,
            line,
            component: exported!,
            description: `${exported} removed`,
          });
          notes.push({ file: filePath, line, message: reason });

          return;
        }
      }
    }

    // ── 2.4 whole-element surgeries (adopt mode) ──
    if (
      !options.preserve &&
      ts.isJsxElement(node) &&
      ts.isIdentifier(node.openingElement.tagName)
    ) {
      const tagName = node.openingElement.tagName;
      const exported = localToExported.get(tagName.text);

      // SidebarBrand: the brand rail carries its mark baked in, so the app's
      // hand-written logo/title children collapse to a bare element. The
      // title text is captured and re-emitted as the header's system title.
      if (exported === "SidebarBrand" && node.children.length > 0) {
        const propTitle = jsxAttributes(ts, node.openingElement.attributes).find(
          (attribute) => attribute.name.getText() === "title",
        );

        const propInit = propTitle?.initializer;

        if (
          propInit &&
          ts.isStringLiteral(propInit) &&
          capturedSidebarTitle == null
        ) {
          capturedSidebarTitle = propInit.text;
        }

        const title = extractBrandTitle(ts, source, node);

        if (title && capturedSidebarTitle == null) {
          capturedSidebarTitle = title;
        }

        edits.push({
          start: node.getStart(source),
          end: node.getEnd(),
          text: "<SidebarBrand />",
        });
        bump(jsxUsage, tagName.text);
        changes.push({
          file: filePath,
          line: lineOf(node.getStart(source)),
          component: "SidebarBrand",
          description:
            "SidebarBrand collapsed to the baked-in brand mark (logo/title children removed)",
        });
        notes.push({
          file: filePath,
          line: lineOf(node.getStart(source)),
          message:
            "The brand rail's mark is fixed: a logo node, children or a subtitle is refused with a dev warning. Only a string title is allowed, and the 2.4 shell shows it in AppHeaderTitle.",
        });

        return;
      }

      // AppHeader: the rail no longer carries the title, it becomes the
      // header's system title, and the search field moves into the actions
      // row as a collapsible trigger.
      if (exported === "AppHeader") {
        if (process.env.HERO_DEBUG) console.error("[dbg] AppHeader branch reached");
        const children = (node).children;
        const opaqueHeader = opaqueHeaderContent(node);

        if (opaqueHeader) notes.push({
          file: filePath, line: lineOf(node.getStart(source)),
          message: "Check the header has a search control and notifications bell: wrappers or expression slots may already render them, so no controls were inserted.",
        });

        const directChild = (name: string) =>
          children.find((child) => {
            if (!ts.isJsxElement(child) && !ts.isJsxSelfClosingElement(child))
              return false;

            const tag = ts.isJsxElement(child)
              ? child.openingElement.tagName
              : child.tagName;

            return ts.isIdentifier(tag) && tag.text === name;
          });

        const searchEl = directChild("AppHeaderSearch");
        const actionsEl = directChild("AppHeaderActions");
        // The search may sit deeper inside an app wrapper, in which case it is
        // improved in place rather than restructured.
        const nestedSearchNodes: TsJsxElement[] = [];

        const findSearch = (parent: TsNode): void => {
          if (!ts.isJsxElement(parent)) return;

          for (const child of parent.children) {
            if (ts.isJsxSelfClosingElement(child) && elementTagName(ts, child) === "AppHeaderSearch") {
              nestedSearchNodes.push(child);

              return;
            }

            if (ts.isJsxElement(child)) findSearch(child);

            if (nestedSearchNodes.length) return;
          }
        };

        if (!searchEl) findSearch(node);
        const nestedSearch = nestedSearchNodes[0];
        const anySearch: TsNode | undefined = searchEl ?? nestedSearch;

        const searchTag = !anySearch
          ? undefined
          : ts.isJsxElement(anySearch)
            ? anySearch.openingElement
            : ts.isJsxSelfClosingElement(anySearch)
              ? anySearch
              : undefined;

        // A collapsible search is the 2.4 header already: nothing to restructure.
        const alreadyCollapsible =
          searchTag !== undefined && hasAttribute(jsxAttributes(ts, searchTag.attributes), "collapsible");

        if (actionsEl && ts.isJsxElement(actionsEl) && !text.includes("<AppHeaderTitle") && !alreadyCollapsible && !opaqueHeader) {
          const actionsTag = actionsEl.openingElement;

          const actionsTagStart = actionsTag.getStart(source);
          const actionsLineStart = text.lastIndexOf("\n", actionsTagStart) + 1;
          const actionsIndent = text.slice(actionsLineStart, actionsTagStart);

          if (searchEl) {
            // 1. The search element leaves its own line.
            const rawSearch = searchEl.getText(source);

            const movedSearch = rawSearch.replace(
              "<AppHeaderSearch",
              "<AppHeaderSearch collapsible",
            );

            let searchStart = searchEl.getStart(source);
            let searchEnd = searchEl.getEnd();
            const searchLineStart = text.lastIndexOf("\n", searchStart) + 1;

            if (text.slice(searchLineStart, searchStart).trim() === "") {
              searchStart = searchLineStart;
              searchEnd = endOfLine(text, searchEnd);

              if (text[searchEnd] === "\n") searchEnd += 1;
            }

            edits.push({ start: searchStart, end: searchEnd, text: "" });

            // 2. It re-enters as the first action, collapsible.
            edits.push({
              start: actionsTag.getEnd(),
              end: actionsTag.getEnd(),
              text: `\n${actionsIndent}  ${movedSearch}`,
            });
            notes.push({
              file: filePath,
              line: lineOf(searchEl.getStart(source)),
              message:
                "collapsible: the round icon swaps itself for the field on click; Escape or " +
                "the close button collapses and clears. data/onSearch wiring is unchanged.",
            });
          } else if (nestedSearch) {
            // Deeper in the tree: leave the app's wrapper alone and make the
            // search collapsible where it stands.
            const tag = (nestedSearch).tagName;
            edits.push({
              start: tag.getEnd(),
              end: tag.getEnd(),
              text: " collapsible",
            });
            notes.push({
              file: filePath,
              line: lineOf((nestedSearch).getStart(source)),
              message:
                "AppHeaderSearch is nested inside the app's own header wrapper, so it was made " +
                "collapsible in place rather than moved into AppHeaderActions.",
            });
          } else {
            // No search at all: write the 2.4 one, as the first action.
            edits.push({
              start: actionsTag.getEnd(),
              end: actionsTag.getEnd(),
              text: `\n${actionsIndent}  <AppHeaderSearch collapsible placeholder="Search" />`,
            });
            neededImports.add("AppHeaderSearch");
            notes.push({
              file: filePath,
              line: lineOf(actionsTagStart),
              message:
                "AppHeaderSearch added as a collapsible trigger. Wire its data/onSearch to your " +
                "own search; the collapsible icon swaps itself for the field on click.",
            });
          }

          bump(jsxUsage, "AppHeaderSearch");

          // 3. The captured rail title becomes the header's system title.
          if (capturedSidebarTitle) {
            const headerTagStart = node.openingElement.getStart(source);

            const headerLineStart =
              text.lastIndexOf("\n", headerTagStart) + 1;

            const headerIndent = text.slice(headerLineStart, headerTagStart);
            edits.push({
              start: actionsLineStart,
              end: actionsLineStart,
              text: `${headerIndent}  <AppHeaderTitle>${capturedSidebarTitle}</AppHeaderTitle>\n`,
            });
            neededImports.add("AppHeaderTitle");
            changes.push({
              file: filePath,
              line: lineOf(actionsTagStart),
              component: "AppHeader",
              description: `System title "${capturedSidebarTitle}" added to the header (moved off the rail)`,
            });
          } else {
            notes.push({
              file: filePath,
              line: lineOf(actionsTagStart),
              message:
                "2.4 shows the system title in the header (the rail is image-only). Add an " +
                "<AppHeaderTitle> element with the app's name before AppHeaderActions.",
            });
          }

          changes.push({
            file: filePath,
            line: lineOf(actionsTagStart),
            component: "AppHeaderSearch",
            description: "AppHeader rendered as a 2.4 header (title + collapsible search)",
          });
        }
      }
    }

    // Only preserve mode moves legacy icons; adopt mode drops them through the standards pass.
    if (options.preserve && (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
      ts.isIdentifier(node.tagName) && localToExported.get(node.tagName.text) === "MetricCard") {
      const attributes = jsxAttributes(ts, node.attributes);
      const line = lineOf(node.getStart(source));

        if (
          hasAttribute(attributes, "description") &&
          hasAttribute(attributes, "icon") &&
          !hasAttribute(attributes, "descriptionAdornment")
        ) {
          const iconAttr = attributes.find(
            (attribute) => attribute.name.getText() === "icon",
          )!;

          const initializer = iconAttr.initializer;
          let iconName: string | null = null;

          if (
            initializer &&
            ts.isJsxExpression(initializer) &&
            initializer.expression &&
            (ts.isJsxSelfClosingElement(initializer.expression) ||
              ts.isJsxElement(initializer.expression))
          ) {
            const tag = ts.isJsxSelfClosingElement(initializer.expression)
              ? initializer.expression.tagName
              : (initializer.expression)
                  .openingElement.tagName;

            if (ts.isIdentifier(tag)) iconName = tag.text;
          }

          if (iconName) {
            // MOVE, not copy: 2.4 cards carry the icon at the footer only,
            // so the top-level icon prop goes away with the adornment added.
            let iconStart = iconAttr.getStart(source);

            while (iconStart > 0 && isWhitespace(text[iconStart - 1]))
              iconStart -= 1;
            edits.push({
              start: iconStart,
              end: iconAttr.getEnd(),
              text: ` descriptionAdornment={<${iconName} size={16} strokeWidth={2} aria-hidden />}`,
            });
            changes.push({
              file: filePath,
              line,
              component: "MetricCard",
              description: `icon moved to descriptionAdornment (${iconName})`,
            });
            notes.push({
              file: filePath,
              line,
              message: `Pick a colour for the ${iconName} adornment. The dashboard set uses black #111111, orange #ec6418, green #006229, graphite #52525b.`,
            });
          } else {
            notes.push({
              file: filePath,
              line,
              message:
                "MetricCard has a description and an icon the codemod could not read - " +
                "add a descriptionAdornment by hand.",
            });
          }
        } else if (
          hasAttribute(attributes, "description") &&
          !hasAttribute(attributes, "icon") &&
          !hasAttribute(attributes, "descriptionAdornment")
        ) {
          notes.push({
            file: filePath,
            line,
            message:
              "MetricCard shows a footer description with no adornment - 2.4 cards carry a " +
              "small icon there. Pick one and add descriptionAdornment.",
          });
        }
    }

    // ── 2.4 component-specific transforms (adopt mode) ──
    if (
      !options.preserve &&
      (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) &&
      ts.isIdentifier(node.tagName)
    ) {
      const tagName = node.tagName;
      const exported = localToExported.get(tagName.text);
      const attributes = jsxAttributes(ts, node.attributes);
      const line = lineOf(node.getStart(source));

      // Notice → Banner: variant value map, children become subtext.
      if (exported === "Notice") {
        const variantAttr = findVariantAttribute(ts, node.attributes);
        const variantInit = variantAttr?.initializer;

        if (variantAttr && (!variantInit || !ts.isStringLiteral(variantInit))) {
          // A computed variant cannot be mapped mechanically: `error` must
          // become `danger`, and only the app knows the runtime value.
          notes.push({
            file: filePath,
            line,
            message:
              "Banner variant is computed. Map it by hand: Notice's default/info -> info, " +
              "success -> success, warning -> warning, error -> danger.",
          });
        }

        if (variantAttr && variantInit && ts.isStringLiteral(variantInit)) {
          const mapped = catalogValue(NOTICE_VARIANTS, variantInit.text);

          if (mapped && mapped !== variantInit.text) {
            edits.push({
              start: variantInit.getStart(source),
              end: variantInit.getEnd(),
              text: `"${mapped}"`,
            });
            changes.push({
              file: filePath,
              line,
              component: "Banner",
              description: `variant "${variantInit.text}" -> "${mapped}"`,
            });
          }
        } else if (!variantAttr) {
          edits.push({
            start: tagName.getEnd(),
            end: tagName.getEnd(),
            text: ` variant="info"`,
          });
          changes.push({
            file: filePath,
            line,
            component: "Banner",
            description:
              'variant "info" added (Banner requires an explicit status)',
          });
        }

        const titleAttr = attributes.find(
          (attribute) =>
            attribute.name.getText() === "title" ||
            attribute.name.getText() === "heading",
        );

        // No title prop: a single expression child is the whole message ,
        // it becomes the heading (Banner's one-liner shape).
        if (
          !titleAttr &&
          ts.isJsxOpeningElement(node) &&
          node.parent &&
          ts.isJsxElement(node.parent) &&
          node.parent.children.length === 1 &&
          ts.isJsxExpression(node.parent.children[0]) &&
          node.parent.children[0].expression
        ) {
          const expr = node.parent.children[0].expression!.getText(source);
          edits.push({
            start: node.getEnd() - 1,
            end: node.parent.getEnd(),
            text: ` heading={${expr}} />`,
          });
          changes.push({
            file: filePath,
            line,
            component: "Banner",
            description: "expression child promoted to the heading prop",
          });
        }
        // No title prop: children that are plain text, or one expression,
        // become the heading. Markup and mixes fall through to the note below.
        else if (
          !titleAttr &&
          ts.isJsxOpeningElement(node) &&
          node.parent &&
          ts.isJsxElement(node.parent) &&
          node.parent.children.length > 0 &&
          childrenAsText(ts, source, node.parent.children) !== null
        ) {
          const joined = childrenAsText(ts, source, node.parent.children);

          edits.push({
            start: node.getEnd() - 1,
            end: node.parent.getEnd(),
            text: ` heading=${joined} />`,
          });
          changes.push({
            file: filePath,
            line,
            component: "Banner",
            description: "text children promoted to the heading prop",
          });
        } else if (
          ts.isJsxOpeningElement(node) &&
          node.parent &&
          ts.isJsxElement(node.parent) &&
          node.parent.children.length > 0
        ) {
          // Remaining children (with or without a heading) move to subtext,
          // which takes text only since 2.4.6. Elements cannot travel.
          const subtext = childrenAsText(ts, source, node.parent.children);

          if (subtext) {
            edits.push({
              start: node.getEnd() - 1,
              end: node.parent.getEnd(),
              text: ` subtext=${subtext} />`,
            });
            changes.push({
              file: filePath,
              line,
              component: "Banner",
              description: "children moved to the subtext prop",
            });
          } else {
            notes.push({
              file: filePath,
              line,
              message:
                "Banner takes text only (2.4.6), and these children hold elements or mix text with " +
                "values. Write the message as one string in subtext (a template string for values that " +
                "are text) and move any element onto the page.",
            });
          }
        }

        if (tagName.text !== "Notice") {
          notes.push({
            file: filePath,
            line,
            message:
              "Notice is imported under an alias, so the tags were not renamed. Point them " +
              "at Banner by hand (props and variant above are already migrated).",
          });
        }
      }

      // TableContent: custom empty icons are retired, the 2.4 empty state
      // renders the default illustration, emptyText feeds the title.
      if (exported === "TableContent") {
        const emptyIconAttr = attributes.find(
          (attribute) => attribute.name.getText() === "emptyIcon",
        );

        if (emptyIconAttr) {
          const initializer = emptyIconAttr.initializer;

          if (
            initializer &&
            ts.isJsxExpression(initializer) &&
            initializer.expression &&
            ts.isIdentifier(initializer.expression)
          ) {
            // A prop flowing down (RegisterPage pattern): retire it through
            // the branding machinery, so the owner's destructure, interface
            // member and the callers' attributes all go too.
            brandingRefs.add(initializer.expression.text);
          }

          // Register the span so the file's own import pruner retires
          // icons that only this attribute used.
          removedRanges.push([
            emptyIconAttr.getStart(source),
            emptyIconAttr.getEnd(),
          ]);
          let start = emptyIconAttr.getStart(source);

          while (start > 0 && isWhitespace(text[start - 1])) start -= 1;
          edits.push({ start, end: emptyIconAttr.getEnd(), text: "" });
          changes.push({
            file: filePath,
            line,
            component: "TableContent",
            description:
              "emptyIcon removed (2.4 empty states render the default illustration)",
          });
          notes.push({
            file: filePath,
            line,
            message:
              "Custom empty icons are retired. emptyText feeds the EmptyState title; pass " +
              "emptyContent for a fully custom state.",
          });
        }
      }

      // SidebarBrand passed as props (logo/title) rather than children: the
      // 2.4 rail carries its own mark, so the props go and the title travels
      // to the header, the same as the children form.
      if (
        exported === "SidebarBrand" &&
        (hasAttribute(attributes, "logo") ||
          hasAttribute(attributes, "title") ||
          hasAttribute(attributes, "subtitle"))
      ) {
        const titleAttr = attributes.find(
          (attribute) => attribute.name.getText() === "title",
        );

        const titleInit = titleAttr?.initializer;

        if (
          titleInit &&
          ts.isStringLiteral(titleInit) &&
          capturedSidebarTitle == null
        ) {
          capturedSidebarTitle = titleInit.text;
        }

        edits.push({
          start: node.getStart(source),
          end: node.getEnd(),
          text: "<SidebarBrand />",
        });
        changes.push({
          file: filePath,
          line,
          component: "SidebarBrand",
          description:
            "SidebarBrand collapsed to the baked-in brand mark (logo/title props removed)",
        });
        notes.push({
          file: filePath,
          line,
          message:
            "The brand rail's mark is fixed: a logo node, children or a subtitle is refused with a dev warning. Only a string title is allowed, and the 2.4 shell shows it in AppHeaderTitle.",
        });
      }

      // AppHeaderSearch already inside the actions row just gains the
      // collapsible trigger (the AppHeader surgery handles the move).
      if (
        exported === "AppHeaderSearch" &&
        !hasAttribute(attributes, "collapsible") &&
        node.parent &&
        ts.isJsxOpeningElement(node.parent) &&
        ts.isIdentifier(node.parent.tagName) &&
        node.parent.tagName.text === "AppHeaderActions"
      ) {
        edits.push({
          start: tagName.getEnd(),
          end: tagName.getEnd(),
          text: ` collapsible`,
        });
        changes.push({
          file: filePath,
          line,
          component: "AppHeaderSearch",
          description: "collapsible added (icon swaps itself for the field)",
        });
      }
    }

    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const tagName = node.tagName;

      if (ts.isIdentifier(tagName) && localToExported.has(tagName.text)) {
        bump(jsxUsage, tagName.text);
      }

      // Tabs driven by local state: report, never rewrite. value/onValueChange
      // arriving as bare identifiers is the useState wiring; only the app
      // knows a good param key, so the site is named instead of edited.
      if (
        ts.isIdentifier(tagName) &&
        localToExported.get(tagName.text) === "Tabs" &&
        !imported.has("useTabsState")
      ) {
        const attrs = jsxAttributes(ts, node.attributes);

        const identifierProp = (name: string): string | null => {
          const attr = attrs.find(
            (attribute) => attribute.name.getText() === name,
          );

          const initializer = attr?.initializer;

          if (
            !initializer ||
            ts.isStringLiteral(initializer) ||
            !ts.isJsxExpression(initializer)
          ) {
            return null;
          }

          const expression = initializer.expression;

          return expression && ts.isIdentifier(expression)
            ? expression.text
            : null;
        };

        const valueName = identifierProp("value");
        const changeName = identifierProp("onValueChange");

        if (valueName && changeName) {
          notes.push({
            file: filePath,
            line: lineOf(node.getStart(source)),
            message:
              `Tabs value/onValueChange are driven by local state (${valueName}/${changeName}). ` +
              `Switch to useTabsState("tab", default) so the active tab persists in the URL: ` +
              `replace the useState call and keep value={${valueName}} onValueChange={${changeName}} as is.`,
          });
        }
      }

      if (!options.preserve && ts.isIdentifier(tagName) && ts.isJsxOpeningElement(node)) {
        const exported = localToExported.get(tagName.text);
        const insert = HEADER_INSERTS.find((entry) => entry.parent === exported);

        if (insert && !insertPoints.has(insert.child) && !enclosingHeaderIsOpaque(node)) {
          const tagStart = node.getStart(source);
          const lineStart = text.lastIndexOf("\n", tagStart) + 1;
          const indent = text.slice(lineStart, tagStart);
          insertPoints.set(insert.child, { at: node.getEnd(), indent });
        }
      }

      // The primary rail shows its header on every viewport, so brand content
      // parked in `mobileHeader` is promoted into a real SidebarHeader. That
      // content is the app's own logo and title, so nothing is invented.
      if (
        !options.preserve &&
        ts.isIdentifier(tagName) &&
        localToExported.get(tagName.text) === "Sidebar" &&
        ts.isJsxOpeningElement(node) &&
        !text.includes("<SidebarHeader")
      ) {
        const mobileHeader = node.attributes.properties.find(
          (property): property is TsJsxAttribute =>
            ts.isJsxAttribute(property) &&
            (property).name.getText() === "mobileHeader",
        );

        const initializer = mobileHeader?.initializer;

        if (mobileHeader && initializer) {
          const raw = initializer.getText(source).trim();

          const inherited = raw.startsWith("{") && raw.endsWith("}")
            ? raw.slice(1, -1).trim()
            : raw;

          // The prop form beats the app's hand-written markup when the header
          // gave us its logo and title.
          const brand = capturedBranding
            ? `<SidebarBrand ${capturedBranding} />`
            : inherited;

          let attrStart = mobileHeader.getStart(source);

          while (attrStart > 0 && isWhitespace(text[attrStart - 1])) attrStart -= 1;
          edits.push({ start: attrStart, end: mobileHeader.getEnd(), text: "" });

          const tagStart = node.getStart(source);
          const lineStart = text.lastIndexOf("\n", tagStart) + 1;
          const indent = text.slice(lineStart, tagStart);
          edits.push({
            start: node.getEnd(),
            end: node.getEnd(),
            text:
              `\n${indent}  <SidebarHeader>\n${indent}    ${brand}\n` +
              `${indent}    <SidebarCollapse />\n${indent}  </SidebarHeader>`,
          });
          neededImports.add("SidebarHeader");
          neededImports.add("SidebarCollapse");
          const line = lineOf(node.getStart(source));
          changes.push({
            file: filePath,
            line,
            component: "Sidebar",
            description: "mobileHeader promoted to a SidebarHeader on the rail",
          });
        }
      }

      // Advise from the element, not the import, so the line points at the
      // usage and the condition can be checked against real attributes.
      if (ts.isIdentifier(tagName)) {
        const exported = localToExported.get(tagName.text);

        if (exported && JSX_ADVISORY.has(exported) && !advised.has(exported)) {
          const attributeNames = new Set(
            node.attributes.properties
              .filter((property) => ts.isJsxAttribute(property))
              .map((property) => (property).name.getText()),
          );

          // The dropped kebab column only matters to a selectable table that
          // never declared row actions.
          const applies =
            exported !== "TableContent" ||
            (attributeNames.has("selectable") && !attributeNames.has("rowActions"));

          if (applies) {
            advised.add(exported);
            notes.push({
              file: filePath,
              line: lineOf(node.getStart(source)),
              message: catalogValue(ADVISORY, exported) ?? exported,
            });
          }
        }
      }

      if (ts.isIdentifier(tagName)) {
        const exported = localToExported.get(tagName.text);

        const migration = exported ? migrationFor(exported, options.preserve) : undefined;

        const elementLine = lineOf(node.getStart(source));

        const presentAttributes = new Set(
          node.attributes.properties
            .filter((property) => ts.isJsxAttribute(property))
            .map((property) => property.name.getText()),
        );

        // A spread may carry the attribute, so absence is only certain without one.
        const hasSpread = node.attributes.properties.some((property) => !ts.isJsxAttribute(property));

        if (migration?.adviseSpread && hasSpread && !advised.has(`spread:${exported}`)) {
          advised.add(`spread:${exported}`);
          notes.push({ file: filePath, line: elementLine, message: migration.adviseSpread });
        }

        if (migration?.adviseUse && !advised.has(`use:${exported}`)) {
          advised.add(`use:${exported}`);
          notes.push({ file: filePath, line: elementLine, message: migration.adviseUse });
        }

        // Only an opening tag owns children; a self-closing tag's parent is some other element.
        if (migration?.adviseChildren && ts.isJsxOpeningElement(node) && node.parent && ts.isJsxElement(node.parent)) {
          const hasChildren = node.parent.children.some(
            (child) => !ts.isJsxText(child) || child.getText(source).trim() !== "",
          );

          if (hasChildren) {
            notes.push({ file: filePath, line: elementLine, message: migration.adviseChildren });
          }
        }

        for (const [attributeName, message] of Object.entries(migration?.adviseMissing ?? {})) {
          if (!presentAttributes.has(attributeName) && !hasSpread && !advised.has(`missing:${exported}`)) {
            advised.add(`missing:${exported}`);
            notes.push({ file: filePath, line: elementLine, message });
          }
        }

        for (const [attributeName, value] of Object.entries(migration?.require ?? {})) {
          if (presentAttributes.has(attributeName) || hasSpread) continue;
          edits.push({
            start: node.tagName.getEnd(),
            end: node.tagName.getEnd(),
            text: ` ${attributeName}="${value}"`,
          });
          changes.push({
            file: filePath,
            line: elementLine,
            component: exported!,
            description: `${attributeName}="${value}" added (now required)`,
          });
        }

        // NOVA CREATE HUB Kit standard filters-grouped-past-two: three or more filters group into the popover.
        if (
          exported === "TableFilter" &&
          !options.preserve &&
          ts.isJsxOpeningElement(node) &&
          node.parent &&
          ts.isJsxElement(node.parent)
        ) {
          const filters = node.parent.children.filter(
            (child) =>
              ts.isJsxElement(child) || ts.isJsxSelfClosingElement(child) || (ts.isJsxExpression(child) && holdsJsx(ts, child)),
          ).length;

          const spread = node.attributes.properties.find(
            (property) =>
              ts.isJsxAttribute(property) &&
              property.name.getText() === "variant" &&
              property.initializer !== undefined &&
              ts.isStringLiteral(property.initializer) &&
              property.initializer.text === "spread",
          );

          if (spread && filters > 2) {
            let start = spread.getStart(source);

            while (start > 0 && isWhitespace(text[start - 1])) start -= 1;
            edits.push({ start, end: spread.getEnd(), text: "" });
            removedRanges.push([spread.getStart(source), spread.getEnd()]);
            changes.push({
              file: filePath,
              line: lineOf(spread.getStart(source)),
              component: "TableFilter",
              description: `variant="spread" removed: ${filters} filters group into the popover (NOVA CREATE HUB Kit standard)`,
            });
          }
        }

        // DashboardPage: `notices={{ top }}` became `notice`; the bottom slot is gone.
        if (exported === "DashboardPage") {
          for (const property of node.attributes.properties) {
            if (!ts.isJsxAttribute(property) || property.name.getText() !== "notices") continue;

            const line = lineOf(property.getStart(source));
            const value = property.initializer;

            const literal =
              value && ts.isJsxExpression(value) && value.expression && ts.isObjectLiteralExpression(value.expression)
                ? value.expression
                : null;

            const entries = literal?.properties ?? [];
            const top = entries.length === 1 ? entries[0] : undefined;

            if (top && ts.isPropertyAssignment(top) && top.name.getText(source) === "top") {
              edits.push({
                start: property.getStart(source),
                end: property.getEnd(),
                text: `notice={${top.initializer.getText(source)}}`,
              });
              changes.push({ file: filePath, line, component: "DashboardPage", description: "notices.top -> notice" });
            } else {
              notes.push({
                file: filePath,
                line,
                message:
                  "DashboardPage notices is replaced by notice: one notice, under the header. The bottom " +
                  "slot is gone, so pick the first unmet state and pass it as notice.",
              });
            }
          }
        }

        for (const property of migration ? node.attributes.properties : []) {
          if (!migration || !ts.isJsxAttribute(property)) continue;
          const attributeName = property.name.getText();
          const line = lineOf(property.getStart(source));
          const renamedValues = migration.values?.[attributeName];
          const initializer = property.initializer;
          const adviseReason = migration.advise?.[attributeName];

          if (adviseReason) notes.push({ file: filePath, line, message: adviseReason });

          const markupReason = migration.adviseMarkup?.[attributeName];

          if (
            markupReason &&
            initializer &&
            ts.isJsxExpression(initializer) &&
            initializer.expression &&
            holdsJsx(ts, initializer.expression)
          ) {
            notes.push({ file: filePath, line, message: markupReason });
          }

          if (renamedValues && initializer && ts.isStringLiteral(initializer)) {
            const next = renamedValues[initializer.text];

            if (next) {
              edits.push({ start: initializer.getStart(source), end: initializer.getEnd(), text: `"${next}"` });
              changes.push({
                file: filePath,
                line,
                component: exported!,
                description: `${attributeName}="${initializer.text}" -> ${attributeName}="${next}"`,
              });
            }
          } else if (
            renamedValues &&
            initializer &&
            // Badge replaced its whole union, so any computed value needs a look; elsewhere only one naming an old value.
            (exported === "Badge" ||
              Object.keys(renamedValues).some((from) => /["'`]/.test(initializer.getText(source)) && initializer.getText(source).includes(from)))
          ) {
            notes.push({
              file: filePath,
              line,
              message:
                `${exported}'s ${attributeName} is computed, not a literal. Map it by hand ` +
                `(${Object.entries(renamedValues).map(([from, to]) => `${from} -> ${to}`).join(", ")}).`,
            });
          }

          const dropOnValue = migration.dropValues?.[attributeName];

          const droppedValue =
            dropOnValue && initializer && ts.isStringLiteral(initializer) && dropOnValue.values.includes(initializer.text)
              ? dropOnValue.note
              : undefined;

          const dropReason = migration.drop?.[attributeName] ?? droppedValue;

          if (dropReason) {
            let start = property.getStart(source);

            while (start > 0 && isWhitespace(text[start - 1])) start -= 1;
            edits.push({ start, end: property.getEnd(), text: "" });
            removedRanges.push([property.getStart(source), property.getEnd()]);
            changes.push({ file: filePath, line, component: exported!, description: `${attributeName} removed` });
            notes.push({ file: filePath, line, message: dropReason });
          }
        }

        const rename = renamedLocals.get(tagName.text);

        if (rename) {
          for (const property of node.attributes.properties) {
            if (!ts.isJsxAttribute(property)) continue;
            const attributeName = property.name.getText();

            const renamedProp = rename.props?.[attributeName];

            if (renamedProp) {
              edits.push({
                start: property.name.getStart(source),
                end: property.name.getEnd(),
                text: renamedProp,
              });
              changes.push({
                file: filePath,
                line: lineOf(property.getStart(source)),
                component: rename.to,
                description: `${attributeName} -> ${renamedProp}`,
              });
              continue;
            }

            if (rename.dropProps?.includes(attributeName)) {
              let start = property.getStart(source);

              while (start > 0 && isWhitespace(text[start - 1])) start -= 1;
              edits.push({ start, end: property.getEnd(), text: "" });
              removedRanges.push([property.getStart(source), property.getEnd()]);
              changes.push({
                file: filePath,
                line: lineOf(property.getStart(source)),
                component: rename.to,
                description: `${attributeName} removed (no longer has any effect)`,
              });
            }
          }
        }
      }

      // Only bare identifiers: `<Nova.Sidebar>` cannot be traced to an import
      // binding here, so it is left alone rather than guessed at.
      if (ts.isIdentifier(tagName)) {
        const component = locals.get(tagName.text);

        if (component) {
          const attribute = findVariantAttribute(ts, node.attributes);
          const initializer = attribute?.initializer;
          const line = lineOf(node.getStart(source));

          if (attribute && (!initializer || !ts.isStringLiteral(initializer))) {
            notes.push({
              file: filePath,
              line,
              message: `${component}'s variant is computed, not a literal. Decide it by hand.`,
            });
          } else {
            const current = initializer && ts.isStringLiteral(initializer)
              ? initializer.text
              : null;


            const target = options.preserve
              ? preserveTarget(component, current)
              : adoptTarget(component, current);

            if (
              !options.preserve &&
              component === "Sidebar" &&
              (current === null || current === "default")
            ) {
              notes.push({
                file: filePath,
                line,
                message:
                  "Sidebar has no variant (the panel surface). It only becomes the brand rail " +
                  'if this layout is flush. Set variant="brand" if it is.',
              });
            }

            if (
              !options.preserve &&
              component === "TableContent" &&
              (current === null || current === "default")
            ) {
              notes.push({
                file: filePath,
                line,
                message:
                  "TableContent has no variant. It only becomes the soft list treatment if its " +
                  'Table is variant="soft". Set variant="soft" if it is.',
              });
            }

            if (target) {
              if (target.kind === "remove" && attribute) {
                // Swallow leading whitespace so no double space is left.
                let start = attribute.getStart(source);

                while (start > 0 && isWhitespace(text[start - 1])) start -= 1;
                edits.push({ start, end: attribute.getEnd(), text: "" });
                changes.push({
                  file: filePath,
                  line,
                  component,
                  description: describe(component, current, target),
                });
              } else if (target.kind === "set") {
                if (initializer && ts.isStringLiteral(initializer)) {
                  edits.push({
                    start: initializer.getStart(source),
                    end: initializer.getEnd(),
                    text: `"${target.value}"`,
                  });
                } else {
                  edits.push({
                    start: tagName.getEnd(),
                    end: tagName.getEnd(),
                    text: ` variant="${target.value}"`,
                  });
                }

                changes.push({
                  file: filePath,
                  line,
                  component,
                  description: describe(component, current, target),
                });
              }
            }
          }
        }
      }
    }

    ts.forEachChild(node, visit);
  };

  visit(source);

  // Dashboard-style pages are hero candidates: collected here, reported once
  // per run, only the app's MAIN dashboard gets the hero, and that choice
  // needs the route map, not a per-file guess.
  if (
    !options.preserve &&
    (jsxUsage.get("MetricCard") ?? 0) >= 2 &&
    !text.includes("HeroBanner")
  ) {
    heroCandidates.push(filePath);
  }

  // Props the deleted branding was the only reader of: an unused destructured
  // parameter fails a noUnusedLocals build. The binding and its interface
  // member go here, the call sites in retireCallSites.
  if (!options.preserve && brandingRefs.size > 0) {
    const wasRemoved = (position: number) =>
      removedRanges.some(([start, end]) => position >= start && position < end);

    const bindings = new Map<string, TsBindingElement>();
    const liveReads = new Set<string>();

    const survey = (node: TsNode): void => {
      if (ts.isIdentifier(node) && brandingRefs.has(node.text)) {
        const parent = node.parent;

        if (parent && ts.isBindingElement(parent) && parent.name === node) {
          bindings.set(node.text, parent);
        } else if (
          !(parent && ts.isPropertySignature(parent) && parent.name === node) &&
          !wasRemoved(node.getStart(source))
        ) {
          liveReads.add(node.text);
        }
      }

      ts.forEachChild(node, survey);
    };

    survey(source);

    for (const [name, binding] of bindings) {
      if (liveReads.has(name)) continue;

      const pattern = binding.parent;

      if (!pattern || !ts.isObjectBindingPattern(pattern)) continue;
      const parameter = pattern.parent;

      if (!parameter || !ts.isParameter(parameter)) continue;

      const owner = parameter.parent;

      const ownerName =
        owner && "name" in owner && owner.name && ts.isIdentifier(owner.name)
          ? owner.name.text
          : null;

      if (!ownerName) continue;

      edits.push(spanWithSeparators(ts, text, source, binding, pattern.elements));

      // The prop's declaration in the interface the parameter is typed with.
      const type = parameter.type;

      if (type && ts.isTypeReferenceNode(type) && ts.isIdentifier(type.typeName)) {
        const interfaceName = type.typeName.text;

        for (const statement of source.statements) {
          if (!ts.isInterfaceDeclaration(statement)) continue;

          if (statement.name.text !== interfaceName) continue;

          const member = statement.members.find(
            (candidate) =>
              ts.isPropertySignature(candidate) &&
              ts.isIdentifier(candidate.name) &&
              (candidate.name).text === name,
          );

          if (member) {
            edits.push({
              start: startWithComments(ts, text, source, member),
              end: endOfLine(text, member.getEnd()),
              text: "",
            });
          }
        }
      }

      const retired = retiredProps.get(ownerName) ?? new Set<string>();
      retired.add(name);
      retiredProps.set(ownerName, retired);

      changes.push({
        file: filePath,
        line: lineOf(binding.getStart(source)),
        component: ownerName,
        description: `${ownerName} prop "${name}" retired (only the removed branding read it)`,
      });
    }
  }

  // A deleted element takes its children with it, often the file's only use of
  // something imported elsewhere: the profile row inside the removed
  // SidebarFooter, say. The library's own specifiers are pruned above.
  if (!options.preserve && removedRanges.length > 0) {
    const insideRemoved = (position: number) =>
      removedRanges.some(([start, end]) => position >= start && position < end);

    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement)) continue;

      if (
        ts.isStringLiteral(statement.moduleSpecifier) &&
        isLibraryImport(statement.moduleSpecifier.text)
      ) {
        continue;
      }

      const named = statement.importClause?.namedBindings;

      if (!named || !ts.isNamedImports(named)) continue;

      const importStart = statement.getStart(source);
      const importEnd = statement.getEnd();
      const live = new Set<string>();

      const countReferences = (node: TsNode): void => {
        if (ts.isIdentifier(node)) {
          const position = node.getStart(source);

          if (
            !(position >= importStart && position < importEnd) &&
            !insideRemoved(position)
          ) {
            live.add(node.text);
          }
        }

        ts.forEachChild(node, countReferences);
      };

      countReferences(source);

      const dead = named.elements.filter((element) => !live.has(element.name.text));

      if (dead.length === 0) continue;

      // Nothing left to import: the whole statement goes.
      if (dead.length === named.elements.length && !statement.importClause?.name) {
        edits.push({
          start: startWithComments(ts, text, source, statement),
          end: endOfLine(text, importEnd),
          text: "",
        });
      } else {
        for (const element of dead) {
          edits.push(spanWithSeparators(ts, text, source, element, named.elements));
        }
      }

      for (const element of dead) {
        changes.push({
          file: filePath,
          line: lineOf(element.getStart(source)),
          component: element.name.text,
          description: `${element.name.text} import removed (no longer used)`,
        });
      }
    }
  }

  // The shell's header carries a search field and a notifications bell. Add
  // whichever the file does not already render, and import it.
  if (!options.preserve) {
    for (const entry of HEADER_INSERTS) {
      const point = insertPoints.get(entry.child);

      if (!point) continue;

      if (text.includes(`<${entry.child}`)) continue;
      edits.push({
        start: point.at,
        end: point.at,
        text: `\n${point.indent}  ${entry.markup}`,
      });
      neededImports.add(entry.child);
      const line = lineOf(point.at);
      changes.push({
        file: filePath,
        line,
        component: entry.child,
        description: `${entry.child} added to ${entry.parent}`,
      });
      notes.push({ file: filePath, line, message: entry.note });
    }

    const missingImports = [...neededImports].filter((name) => !imported.has(name));

    if (missingImports.length > 0) {
      const anchor = [...specifiers.values()].sort(
        (a, b) => b.node.getEnd() - a.node.getEnd(),
      )[0];

      if (anchor) {
        // Match the import's own shape: one name per line when it is already
        // broken across lines, otherwise inline after the last specifier.
        const anchorStart = anchor.node.getStart(source);
        const lineStart = text.lastIndexOf("\n", anchorStart - 1) + 1;
        const indent = text.slice(lineStart, anchorStart);
        const multiline = indent.trim() === "" && indent.length > 0;
        edits.push({
          start: anchor.node.getEnd(),
          end: anchor.node.getEnd(),
          text: multiline
            ? missingImports.map((name) => `,\n${indent}${name}`).join("")
            : missingImports.map((name) => `, ${name}`).join(""),
        });
      }
    }
  }

  // An element deletion that took the last usage with it leaves an unused
  // import, which fails a noUnusedLocals build. Take the specifier too.
  for (const [local, removed] of jsxRemoved) {
    if ((jsxUsage.get(local) ?? 0) !== removed) continue;
    const specifier = specifiers.get(local);

    if (!specifier) continue;
    const { node, siblings, index } = specifier;
    let start = node.getStart(source);
    let end = node.getEnd();

    if (index < siblings.length - 1) {
      end = siblings[index + 1].getStart(source);
    } else if (index > 0) {
      start = siblings[index - 1].getEnd();
    }

    edits.push({ start, end, text: "" });
    changes.push({
      file: filePath,
      line: lineOf(node.getStart(source)),
      component: local,
      description: `${local} import removed (no longer used)`,
    });
  }

  if (edits.length === 0) return { text, changes, notes };

  // Back to front, so offsets stay valid.
  const ordered = mergeOverlaps([...edits]).sort(backToFront);
  let next = text;

  for (const edit of ordered) {
    next = next.slice(0, edit.start) + edit.text + next.slice(edit.end);
  }

  return { text: next, changes, notes };
}

export async function runMigrate(options: MigrateOptions): Promise<MigrateResult> {
  // createRequire rejects a relative filename.
  const root = path.resolve(options.root);
  const ts = await loadTypeScript(root);
  const files = await collectSourceFiles(root);

  const changes: MigrateChange[] = [];
  const notes: MigrateNote[] = [];
  let filesChanged = 0;

  capturedBranding = null;
  capturedSidebarTitle = null;
  heroCandidates = [];
  retiredProps.clear();

  // Scan pass. Discarded except for the branding it captures and the props it
  // finds orphaned, both of which the write pass needs up front: the rail and
  // the shell's callers usually live in other files.
  if (!options.preserve) {
    for (const file of files) {
      const text = await readFile(file, "utf8");

      if (!LIBRARY_NAMES.some(name => text.includes(name))) continue;
      migrateSource(ts, file, text, options);
    }
  }

  for (const file of files) {
    const text = await readFile(file, "utf8");
    let next = text;

    if (LIBRARY_NAMES.some(name => text.includes(name))) {
      const result = migrateSource(ts, file, next, options);
      changes.push(...result.changes);
      notes.push(...result.notes);
      next = result.text;
    }

    if (!options.preserve) {
      const retired = retireCallSites(ts, file, next);
      changes.push(...retired.changes);
      next = retired.text;
    }

    if (next !== text) {
      filesChanged += 1;

      if (options.write) await writeFile(file, next, "utf8");
    }
  }

  if (heroCandidates.length > 0) {
    notes.push({
      file: heroCandidates[0],
      line: 1,
      message:
        "2.4 adds a HeroBanner - but ONLY on the app's main dashboard page (the home route), " +
        "never on module or sub-dashboard pages. Identify the main dashboard from these " +
        "MetricCard-heavy candidates: " +
        heroCandidates.map((candidate) => candidate.replace(root + "/", "")).join(", ") +
        ". Insert it UNDER the page/section title (after the SectionHeader when one exists), " +
        "before the content; Notices render under it. Run `novaui add-hero` with the " +
        "dashboard files to actually write them.",
    });
  }

  return { filesScanned: files.length, filesChanged, changes, notes };
}
