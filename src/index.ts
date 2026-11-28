import "./types/css-custom-properties";
import "./styles/theme.css";

// Set the default adapter BEFORE any component/hook code runs.
import { setRouterAdapter, setRouterSearchState } from "./adapters/registry";
import { useReactRouterAdapter, useReactRouterSearchState } from "./adapters/react-router-adapter";

setRouterAdapter(useReactRouterAdapter);

setRouterSearchState(useReactRouterSearchState);

export * from "./components/theme";

export * from "./components/app-switcher";

export * from "./components/launchpad";

export * from "./components/logo-intro";

export * from "./components/nova-logo";

export * from "./components/list-item";

export * from "./components/app-header";

export * from "./components/app-layout";

export * from "./components/approval-chain";

export * from "./components/avatar";

export * from "./components/badge";

export * from "./components/banner";

export * from "./components/breadcrumb";

export * from "./components/bulk-import-modal";

export * from "./components/button";

export * from "./components/button-list";

export * from "./components/calendar-display";

export * from "./components/card";

export * from "./components/checkbox";

export * from "./components/combobox";

export * from "./components/confirm-popup";

export * from "./components/command";

export * from "./components/country-selector";

export * from "./components/date-selector";

export * from "./components/table";

export * from "./components/table-detail-cell";

export * from "./components/field";

export * from "./components/form";

export * from "./components/calendar-view";

export * from "./components/dots-loader";

export * from "./components/error-screen";

export * from "./components/hero-banner";

export * from "./components/infinite-cursor";

export * from "./components/input";

export * from "./components/login-screen";

export * from "./components/otp-input";

export * from "./components/page-banner";

export * from "./components/page-section";

export * from "./components/phone-number-input";

export * from "./components/date-range-selector";

export * from "./components/dialog";

export * from "./components/document-viewer";

export * from "./components/draggable";

export * from "./components/dropdown";

export * from "./components/empty-state";

export * from "./components/expandable-item";

export * from "./components/export-button";

export * from "./components/metric-card";

export * from "./components/metric-cards";

// Platform tools: dashboard building blocks (listed under "Platform tools" in the docs and MCP).
export * from "./components/chart-card";

export * from "./components/dashboard-grid";

export * from "./components/dashboard-page";

export * from "./components/remove-button";

export * from "./components/reveal-id";

export * from "./components/score-meter";

export * from "./components/stat-icon";

export * from "./components/modal";

export * from "./components/network-operator";

export * from "./components/notification-dock";

export * from "./components/item-browser";

export * from "./components/official-document";

export * from "./components/popover";

export * from "./components/popup";

export * from "./components/quick-actions";

export * from "./components/profile-popover";

export * from "./components/progress-bar";

export * from "./components/radio-group";

export * from "./components/record-preview";

export * from "./components/record-cell";

export * from "./components/processing-widget";

export * from "./components/role-select";

export * from "./components/section-header";

export * from "./components/sheet";

export * from "./components/sidebar";

export * from "./components/signature";

export * from "./components/sortable";

export * from "./components/stepper";

export * from "./components/switch";

export * from "./components/tabs";

export * from "./components/time-selector";

export * from "./components/timeline";

export * from "./components/version-pin";

export type { NovaVersion } from "./types/version";

export { NOVA_VERSIONS, LATEST_NOVA_VERSION, isNovaVersion } from "./types/version";

export * from "./components/textarea";

export * from "./components/toast";

export * from "./components/tooltip";

export * from "./components/upload-field";

export * from "./components/worksheet";

export * from "./contexts/router-adapter-context";

export { getRouterAdapter, setRouterAdapter } from "./adapters/registry";

export { useReactRouterAdapter } from "./adapters/react-router-adapter";

export * from "./hooks";

export {
  stringToHue,
  gradientFromString,
  vividGradientFromString,
  patternIndexFromString,
  gradientIndexFromString,
  overlayIndexFromString,
} from "./utils/stringToColor";

export {
  exportToCsv,
  exportToXlsx,
  exportToPdf,
  formatFilenameTimestamp,
} from "./utils/export";

export type { ExportMeta } from "./utils/export";
