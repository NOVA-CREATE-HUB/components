import type { Rule } from "./docs.js";

export const UI_STANDARDS: Rule[] = [
  {
    id: "standard-quick-actions", title: "Use the shared quick-action components", severity: "do",
    components: ["quick-actions", "dashboard-patterns", "list-item"],
    body: "Use QuickActions for quick-action groups and QuickActionCard for standalone shortcuts. Supply real labels, icons and permitted destinations through their documented props. Keep permission checks and routing in the application. Do not recreate quick actions with ListItem rows, custom link cards or a separate arrow-button layout. Keep the shared tile layout and design tokens; avoid extra padded wrappers inside a Card. Detect violations by reviewing every quick-action and shortcut section for an import from @nova-create-hub/components.",
  },
  {
    id: "standard-components-first", title: "Compose the shared library", severity: "do",
    components: [],
    body: "Use the library's components for application controls and layout. Search components, read the actual types and examples, and compose existing primitives before creating custom UI. Library internals may implement primitives; consumer applications should use them.",
  },
  {
    id: "standard-queried-options", title: "Queried options use Combobox", severity: "do",
    components: ["combobox", "dropdown"],
    body: "Use Combobox for options fetched from a server so people can search. Reserve Dropdown for a small, fixed list known in advance. Strongly recommend the built-in cursor through hasMore, onLoadMore and loadingMore for paginated options. Pagination is optional for bounded lists; callers supply the fetch callback, never their own scroll observer.",
  },
  {
    id: "standard-facets", title: "Prefer facets for collection filters", severity: "do",
    components: ["item-browser", "table", "combobox"],
    body: "Prefer FacetFilter with multiple selections, a clear All choice and real counts when the API supplies them. Values are OR-ed within a facet and combined across facets. Do not invent counts. Group more than two filter controls through the library's overflow mechanism.",
  },
  {
    id: "standard-url-state", title: "Restore only the current route's state", severity: "do",
    components: ["item-browser", "table", "tabs", "router-adapter"],
    body: "Use useViewState, useFacetState, useTableState and useTabsState instead of copying query strings into local state. Initialize from the current URL, support reload and back/forward, and scope multiple collections with distinct paramPrefix and view keys. Preserve unrelated query parameters. Route links must not blindly copy the source route's filters. Test invalid values, defaults, clear/reset, navigation and independent collections.",
  },
  {
    id: "standard-identity-cell", title: "Names and references share an identity cell", severity: "do",
    components: ["table", "list-item", "item-browser", "table-detail-cell"],
    body: "Never render a database ID or UUID as its own table cell or label. Pair a real name with an icon, image or image group, and place the human-readable business reference beneath the name. Every list row and table identity cell has a visual identity. Keep database IDs internal for keys, routes and payloads. Do not invent names from IDs.",
  },
  {
    id: "standard-generated-identifiers", title: "The backend owns generated identifiers", severity: "dont",
    components: ["form", "form-field"],
    body: "Do not ask a person to type a generated database ID, reference or version number into a regular Input. Use searchable named selections for relationships. A server-issued business reference may be displayed read-only; a separately required external reference is a different field and must be named clearly.",
  },
  {
    id: "standard-api-decisions", title: "Agree the customization API before promotion", severity: "do",
    components: ["record-preview", "item-browser", "login-screen", "error-screen"],
    body: "When importing an application's UI into this library, ask which images, SVGs, icons, labels and messages are caller-editable, which have fixed internal defaults and which allow explicit overrides. Show the proposed call-site API in the conversation before building new customization behavior. Every handover includes a real invocation plus editable and fixed parts; a changelog entry alone is insufficient.",
  },
  {
    id: "standard-tools-taxonomy", title: "Separate components from platform tools", severity: "do",
    components: [],
    body: "Components are reusable controls and composition primitives. Platform tools are branded screens and domain-aware workflows, such as LoginScreen, ErrorScreen/404 pages, ItemCard and RecordPreview. Document platform tools separately without changing their import paths. Ask about unclear ownership instead of moving application-specific assumptions into a generic primitive.",
  },
  {
    id: "standard-surfaces", title: "Use tokens and respect surface padding", severity: "do",
    components: ["card", "modal", "popup", "tabs"],
    body: "Use design tokens for colors, typography, borders, radii and motion. Avoid padded wrappers inside surfaces that already own their padding. Place the page title before tabs, use the documented Tabs API, and avoid redundant headings. Put actions in the owning component's action slot.",
  },
  {
    id: "standard-modal", title: "Use Modal for centered dialogs", severity: "do",
    components: ["modal", "popup", "confirm-popup"],
    body: "Use Modal for new centered dialogs. It shares Popup's frame and behavior, with separate implementations. Render an external opener and control Modal with open and onOpenChange; Modal has no trigger prop or ModalTrigger. Popup retains its own API. Pass title, description, body and semantic actions; choose default, wide or max sizing. ModalContent includes the portal and backdrop. Guard unsaved changes with preventClose, mark a Cancel action guarded, and call useModal().requestClose() from a custom button; never build a separate discard confirmation. Focus returns to the opener automatically; use onCloseAutoFocus only for a different target. Do not use retired Dialog primitives, ModalOverlay, the 2.4 size names (sm, md, lg, xl, 2xl, full), returnFocusTo or preferOlderVersion; run novaui migrate to remove them.",
  },
  {
    id: "standard-tabs", title: "Prefer flat-primary tabs", severity: "do",
    components: ["tabs"],
    body: "Use Tabs variant=\"flat-primary\" for new interfaces. Prefer its rectangular tabs over pill-shaped tabs. Render the page title first, then the tab strip above the content it changes. Preserve keyboard navigation and visible focus in both themes.",
  },
  {
    id: "standard-accessibility-matrix", title: "Verify accessibility in the browser", severity: "do",
    components: ["theme", "app-header", "badge", "banner"],
    body: "Browser testing is required for theme or accessibility changes. Use Playwright in light and dark mode at mobile, tablet, desktop and large-screen sizes. Check higher contrast, strong focus, link underlines, bold text, text spacing, reduced motion and forced colours, separately and together. Test portaled menus and dialogs too. Run automated WCAG checks, keyboard interactions and contrast measurements; inspect screenshots. Keep the accessibility pre-push gate enabled. Automated checks supplement human review.",
  },
  {
    id: "standard-media-motion", title: "Use intentional images and SVG-first motion", severity: "do",
    components: ["record-preview", "item-browser"],
    body: "Use relevant built-in file icons and truthful preview states; failed images return to the owning component's real fallback. Prefer SVG and CSS animations, then native SVG/Web Animations for media-synchronized motion. Respect reduced motion. Preserve keyboard access, focus, contrast and mobile actions.",
  },
  {
    id: "standard-honest-states", title: "Keep data states truthful", severity: "do",
    components: [],
    body: "Loading, empty, filtered-empty, failed and restricted states are different. Use the owning component's state props and explain disabled actions. Never fabricate rows, metrics, counts, names, dates or transcripts to hide missing API data. Test rendered screens in Playwright.",
  },
  {
    id: "standard-quality-gates", title: "Run checks and perform the human review", severity: "do",
    components: [],
    body: "Run npx novaui check and read all standards it prints, plus the repository's AGENTS.md/CLAUDE.md and applicable local rules. Apply the shipped anti-slop core, UI, copywriting, human/accessibility, mobile layout and comment skills. Oxlint covers TypeScript rules; visual and editorial guidance requires an explicit review. Passing AST checks alone does not prove UI quality. Run typecheck, existing lint, relevant tests and build. Library build changes also run check:treeshake.",
  },
];

export function formatUiStandards(): string {
  return UI_STANDARDS.map((rule) => `## ${rule.title}\n\n${rule.body}`).join("\n\n");
}
