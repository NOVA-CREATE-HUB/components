// sync-repo-rules: pinned. The library's own choice of which NOVA CREATE HUB Kit rules ship to apps.
//
// The NOVA CREATE HUB Kit standards, as an app built on @nova-create-hub/components alone must follow them. NOVA CREATE HUB Kit
// is a later phase: today an app composes the library directly, and these rules are how it builds
// in accordance with the same standards the kit will later make easier. `novaui check` runs exactly
// this set in any app, bundled from this harness by mcp/scripts/prepare-dist.mjs.
//
// A rule is listed when its fix is reachable with @nova-create-hub/components. Rules whose fix needs a kit
// module (@nova/kit/charts, FormPage, FormScreenCard, FilterDropdown, PageSkeleton, DetailLayout,
// WorkflowActions) or one app's architecture (the endpoint factory, src/constants/routes.ts, the
// invalidation map, served headers) stay out. The build fails when an id here is not in the harness.
export const APP_STANDARDS = [
  'list-items-have-gap',
  'dashboard-lists-scroll',
  // Accessibility
  'no-nested-interactive',
  'no-faux-button',
  'picker-needs-accessible-name',
  'aria-controls-target-exists',
  'aria-current-on-control',

  // Notices: one, at the top, reporting a state
  'notices-outside-surfaces',
  'notices-at-page-top',
  'one-notice-per-page',
  'no-informational-notice',
  'no-notice-in-popup',

  // Cards and surfaces
  'no-card-in-card',
  'card-library-default',
  'card-padding-chain',
  'list-gap-instead-of-divider',
  'redundant-card-header',
  'no-duplicate-heading',
  'no-heading-restating-field-label',
  'page-root-sets-rhythm',
  'no-inline-style',

  // Tabs
  'tabs-library-default',
  'tabs-above-card',
  'tab-counts-use-badge',
  'tab-destination-has-no-title',
  'tables-share-one-tab-strip',
  'status-filter-is-tabs',
  'linked-records-are-tabs',
  'groups-are-tabs-not-stacked',

  // Tables and filters
  'table-inside-card',
  'table-slot-vocabulary',
  'table-keeps-its-chrome',
  'table-header-search-right-filters-left',
  'table-page-has-filters',
  'no-identifier-column',
  'no-raw-iso-in-a-cell',
  'filter-overflow-threshold',
  'filters-grouped-past-two',
  'filter-needs-name',

  // Dashboards and metrics
  'dashboard-sections-in-page-section',
  'dashboard-header',
  'dashboard-quick-actions-from-library',
  'dashboard-soft-table',
  'metric-cards-from-the-kit',
  'metric-card-variant-soft',
  'metric-cards-row-of-four',
  'metric-card-no-icon',
  'metric-caption-one-line',
  'section-gap-after-metric-cards',

  // Fields and forms
  'field-fits-meaning',
  'field-error-needs-a-predicate',
  'fetched-list-is-combobox',
  'fetched-dropdown-is-combobox',
  'reference-field-is-combobox',
  'enum-field-is-dropdown',
  'filter-reference-is-combobox',
  'id-field-is-picker',
  'picker-loading-state',
  'no-typed-id-fallback',
  'no-comma-separated-list',
  'no-native-controls',
  'no-inline-editable-list-rows',
  'memoized-options',
  'form-without-schema',
  'form-state-in-usestate',
  'forms-use-react-hook-form',
  'forms-validate-with-schema',
  'validation-message-register',

  // Buttons and overlays
  'destructive-button-variant',
  'page-buttons-not-small',
  'page-header-action-size',
  'button-loading-state',
  'menu-action-label-length',
  'overflow-menu-is-popover',
  'dialog-only-for-confirmation',
  'modal-without-input-is-a-dialog',
  'popup-form-is-short',

  // Shell and navigation
  'app-header-complete',
  'notifications-is-a-header-widget',
  'no-mobile-screen-guard',
  'actions-button-primary',
  'sidebar-route-top-level',
  'sidebar-page-no-breadcrumbs',

  // Copy
  'corporate-copy-register',
  'short-structure-names',
  'no-spec-id-in-ui',
  'no-backend-leak-in-ui',
  'no-dash-placeholder',
  'no-em-dash',
  'no-emoji',

  // Honest data
  'no-browser-filtering',
  'no-oversized-page-fetch',
  'no-placeholder-data',
  'no-hardcoded-fallbacks',
];
