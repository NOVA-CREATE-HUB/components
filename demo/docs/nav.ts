import { PLATFORM_TOOLS } from "../../mcp/src/doc-categories";

export interface DocNavItem {
	slug: string;
	title: string;
}

export interface DocNavSection {
	title: string;
	items: DocNavItem[];
}

export const docNavSections: DocNavSection[] = [
	{
		title: "Guide",
		items: [
			{ slug: "getting-started", title: "Getting started" },
			{ slug: "hooks", title: "Hooks" },
			{ slug: "infinite-scroll", title: "Infinite scroll" },
			{ slug: "theme", title: "Theme" },
			{ slug: "router-adapter", title: "RouterAdapter" },
			{ slug: "design-standards", title: "Design standards" },
			{ slug: "tree-shaking", title: "Tree shaking" },
			{ slug: "changelog", title: "Changelog" },
			{ slug: "migration-v2", title: "Migration guide: update to latest" },
		],
	},
	{
		title: "Components",
		items: [
			{ slug: "app-header", title: "AppHeader" },
			{ slug: "app-layout", title: "AppLayout" },
			{ slug: "app-switcher", title: "AppSwitcher (Deprecated)" },
			{ slug: "badge", title: "Badge" },
			{ slug: "banner", title: "Banner" },
			{ slug: "breadcrumb", title: "Breadcrumb" },
			{ slug: "button", title: "Button" },
			{ slug: "button-list", title: "ButtonList" },
			{ slug: "calendar-display", title: "CalendarDisplay" },
			{ slug: "calendar-view", title: "CalendarView" },
			{ slug: "card", title: "Card" },
			{ slug: "checkbox", title: "Checkbox" },
			{ slug: "nova-logo", title: "NovaLogo" },
			{ slug: "combobox", title: "Combobox" },
			{ slug: "confirm-popup", title: "ConfirmPopup" },
			{ slug: "command", title: "Command" },
			{ slug: "country-selector", title: "CountrySelector (Deprecated)" },
			{ slug: "date-selector", title: "DateSelector" },
			{ slug: "date-range-selector", title: "DateRangeSelector" },
			{ slug: "dialog", title: "Dialog (Deprecated)" },
			{ slug: "document-viewer", title: "DocumentViewer" },
			{ slug: "dots-loader", title: "DotsLoader" },
			{ slug: "draggable", title: "Draggable" },
			{ slug: "dropdown", title: "Dropdown" },
			{ slug: "empty-state", title: "EmptyState" },
			{ slug: "expandable-item", title: "ExpandableItem" },
			{ slug: "export-button", title: "ExportButton" },
			{ slug: "form", title: "Form" },
			{ slug: "form-field", title: "FormField" },
			{ slug: "list-item", title: "ListItem" },
			{ slug: "logo-intro", title: "LogoIntro" },
			{ slug: "metric-card", title: "MetricCard" },
			{ slug: "modal", title: "Modal" },
			{ slug: "network-operator", title: "NetworkOperator" },
			{ slug: "page-banner", title: "PageBanner" },
			{ slug: "page-section", title: "PageSection" },
			{ slug: "otp-input", title: "OtpInput" },
			{ slug: "phone-number-input", title: "PhoneNumberInput" },
			{ slug: "popover", title: "Popover" },
			{ slug: "popup", title: "Popup" },
			{ slug: "quick-actions", title: "QuickActions" },
			{ slug: "progress-bar", title: "ProgressBar" },
			{ slug: "radio-group", title: "RadioGroup" },
			{ slug: "reveal-id", title: "RevealId" },
			{ slug: "section-header", title: "SectionHeader" },
			{ slug: "sheet", title: "Sheet" },
			{ slug: "sidebar", title: "Sidebar" },
			{ slug: "sortable", title: "Sortable" },
			{ slug: "stepper", title: "Stepper" },
			{ slug: "switch", title: "Switch" },
			{ slug: "table", title: "Table" },
			{ slug: "table-detail-cell", title: "TableDetailCell" },
			{ slug: "tabs", title: "Tabs" },
			{ slug: "time-selector", title: "TimeSelector" },
			{ slug: "timeline", title: "Timeline" },
			{ slug: "toast", title: "Toast" },
			{ slug: "tooltip", title: "Tooltip" },
			{ slug: "upload-field", title: "UploadField" },
			{ slug: "worksheet", title: "Worksheet" },
		],
	},
	{
		title: "Platform tools",
		items: PLATFORM_TOOLS,
	},
];
