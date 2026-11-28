import { useCallback, useState, type ComponentType } from "react";
import {
  Banner,
  Button,
  ButtonList,
  BulkImportModal,
  Combobox,
  DocumentViewer,
  Dropdown,
  ErrorScreen,
  LoginScreen,
  Modal,
  type BulkImportField,
  type ComboboxOption,
  type ErrorScreenVariant,
} from "@nova-create-hub/components";
import { RecordPreviewExample } from "../../docs/previews/examples/record-preview.example";
import { ProcessingWidgetExample } from "../../docs/previews/examples/processing-widget.example";
import { TableDetailCellExample } from "../../docs/previews/examples/table-detail-cell.example";
import { InfiniteScrollExample } from "../../docs/previews/examples/infinite-scroll.example";
import { MetricCardsItemsExample } from "../../docs/previews/examples/metric-cards-items.example";
import { ChartCardExample } from "../../docs/previews/examples/chart-card.example";
import { DashboardGridExample } from "../../docs/previews/examples/dashboard-grid.example";
import { DashboardPageExample } from "../../docs/previews/examples/dashboard-page.example";
import { ScoreMeterExample } from "../../docs/previews/examples/score-meter.example";
import { RemoveButtonExample } from "../../docs/previews/examples/remove-button.example";
import { StatIconExample } from "../../docs/previews/examples/stat-icon.example";
import { ItemBrowserExample } from "../../docs/previews/examples/item-browser.example";
import { BadgeVariantsExample } from "../../docs/previews/examples/badge-variants.example";
import { BannerExample } from "../../docs/previews/examples/banner.example";
import { CommandInlineExample } from "../../docs/previews/examples/command-inline.example";
import { TableTabsFilterExample } from "../../docs/previews/examples/table-tabs-filter.example";
import { SignatureExample } from "../../docs/previews/examples/signature.example";
import { SplitLoginExample } from "../../docs/previews/examples/login-screen.example";
import { AppHeaderNotificationsViewAllExample } from "../../docs/previews/examples/app-header-notifications-view-all.example";
import { RichTextExample } from "../../docs/previews/examples/rich-text.example";
import { AppHeaderFloatingAccessibilityExample } from "../../docs/previews/examples/app-header-floating-accessibility.example";
import { UploadFieldStatusCardsExample } from "../../docs/previews/examples/upload-field-status-cards.example";
import { PopupLongTitleExample } from "../../docs/previews/examples/popup-long-title.example";
import { LaunchpadFullscreenExample } from "../../docs/previews/examples/launchpad-fullscreen.example";
import { PhoneNumberInputExample } from "../../docs/previews/examples/phone-number-input.example";
import { ComboboxMultiExample } from "../../docs/previews/examples/combobox-multi.example";
import { TableFilterSpreadExample } from "../../docs/previews/examples/table-filter-spread.example";
import { QuickActionsExample } from "../../docs/previews/examples/quick-actions.example";
import { RevealIdExample } from "../../docs/previews/examples/reveal-id.example";
import { BreadcrumbBackExample } from "../../docs/previews/examples/breadcrumb-back.example";
import { NotificationDockExample } from "../../docs/previews/examples/notification-dock.example";
import { NovaLogoExample } from "../../docs/previews/examples/nova-logo.example";
import { LogoIntroExample } from "../../docs/previews/examples/logo-intro.example";
import { SortableExample } from "../../docs/previews/examples/sortable.example";
import { WHATS_NEW as COPY } from "./labels";

const IMPORT_FIELDS: BulkImportField[] = [
  { key: "name", label: COPY.documentName, required: true, example: COPY.documentExample },
  { key: "reference", label: COPY.reference, example: COPY.referenceExample },
];

const OPTIONS: ComboboxOption[] = [
  { value: "minutes", label: COPY.minutes, count: 3 },
  { value: "budget", label: COPY.budget, count: 2 },
];

const ERROR_OPTIONS = [...COPY.errorVariants];

function selectedLabel(selected: ComboboxOption[]) {
  return `${COPY.samplePrefix}: ${selected[0]?.label ?? ""}`;
}

function SelectionPreview() {
  const [value, setValue] = useState<string | null>("minutes");

  return <Combobox aria-label={COPY.selections} options={OPTIONS} value={value}
    onValueChange={setValue} selectedLabel={selectedLabel} />;
}

function ImportPreview() {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);
  const complete = useCallback(() => setOpen(false), []);

  return <>
    <Button variant="outline" onClick={show}>{COPY.importTrigger}</Button>
    <BulkImportModal title={COPY.importTitle} fields={IMPORT_FIELDS} open={open}
      onOpenChange={setOpen} onComplete={complete} />
  </>;
}

function ModalPreview() {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);

  return <>
    <Button variant="outline" onClick={show}>{COPY.popupTrigger}</Button>
    <Modal size="max" open={open} onOpenChange={setOpen}
      title={COPY.popupTitle} description={COPY.popupDescription}
      actions={[{ label: COPY.close, variant: "outline" }]} />
  </>;
}

function ErrorPreview() {
  const [open, setOpen] = useState(false);
  const [variant, setVariant] = useState<ErrorScreenVariant>("not-found");
  const close = useCallback(() => setOpen(false), []);
  const show = useCallback(() => setOpen(true), []);

  const changeVariant = useCallback((value: string | null) => {
    const selected = COPY.errorVariants.find((option) => option.value === value);

    if (selected) setVariant(selected.value);
  }, []);

  return <>
    <Button variant="outline" onClick={show}>{COPY.previewError}</Button>
    <Modal size="max" title={COPY.errorTitle} open={open} onOpenChange={setOpen}
      className="whats-new__screen-popup"
      headerContent={<Dropdown aria-label={COPY.errorVariant} options={ERROR_OPTIONS}
        value={variant} onValueChange={changeVariant} />}>
      <ErrorScreen variant={variant} focusOnMount={false} primaryAction={{ onClick: close }}
        secondaryAction={{ onClick: close }} helpHref="/docs/error-screen"
        navItems={[{ label: COPY.home, href: "/" }]} />
    </Modal>
  </>;
}

// Shown on request: the page header already carries the accessibility control.
function FloatingAccessibilityPreview() {
  const [shown, setShown] = useState(false);
  const toggle = useCallback(() => setShown((current) => !current), []);

  return <>
    <Button variant="outline" onClick={toggle}>{shown ? COPY.hideFloating : COPY.showFloating}</Button>
    {shown ? <AppHeaderFloatingAccessibilityExample /> : null}
  </>;
}

function LoginErrorPreview() {
  const [open, setOpen] = useState(false);
  const show = useCallback(() => setOpen(true), []);

  return <>
    <Button variant="outline" onClick={show}>{COPY.previewLogin}</Button>
    <Modal size="max" title={COPY.loginTitle} open={open} onOpenChange={setOpen}
      className="whats-new__screen-popup">
      <SplitLoginExample />
    </Modal>
  </>;
}

function LoginPreview() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const show = useCallback(() => setOpen(true), []);

  return <>
    <Button variant="outline" onClick={show}>{COPY.previewLogin}</Button>
    <Modal size="max" title={COPY.loginTitle} open={open} onOpenChange={setOpen}
      className="whats-new__screen-popup">
      <LoginScreen onLogin={close} helpLink={{ label: COPY.help, href: "/docs/login-screen" }} />
    </Modal>
  </>;
}

function ActionPreview() {
  const [message, setMessage] = useState<string>();
  const apply = useCallback(() => setMessage(COPY.applied), []);
  const cancel = useCallback(() => setMessage(COPY.cancelled), []);

  return <><ButtonList align="fill" actions={[
    { label: COPY.apply, variant: "primary", onClick: apply },
    { label: COPY.cancel, variant: "outline", onClick: cancel },
  ]} />{message ? <Banner variant="info" subtext={message} /> : null}</>;
}

function DocumentPreview() {
  return <DocumentViewer src="/record-preview/notes.pdf" name="Preview notes.pdf"
    showToolbar={false} download={false} className="whats-new__document" />;
}

export const RELEASE_PREVIEWS = {
  "record-preview": RecordPreviewExample,
  "processing-widget": ProcessingWidgetExample,
  "table-detail-cell": TableDetailCellExample,
  "infinite-scroll": InfiniteScrollExample,
  "metric-cards-items": MetricCardsItemsExample,
  "chart-card": ChartCardExample,
  "dashboard-grid": DashboardGridExample,
  "dashboard-page": DashboardPageExample,
  "score-meter": ScoreMeterExample,
  "remove-button": RemoveButtonExample,
  "stat-icon": StatIconExample,
  "item-browser": ItemBrowserExample,
  "modal": ModalPreview,
  "bulk-import-modal": ImportPreview,
  "combobox": SelectionPreview,
  "document-viewer": DocumentPreview,
  "signature": SignatureExample,
  "command": CommandInlineExample,
  "button-list": ActionPreview,
  "banner": BannerExample,
  "table": TableTabsFilterExample,
  "badge": BadgeVariantsExample,
  "error-screen": ErrorPreview,
  "login-screen": LoginPreview,
  "login-screen-error": LoginErrorPreview,
  "notifications-view-all": AppHeaderNotificationsViewAllExample,
  "floating-accessibility": FloatingAccessibilityPreview,
  "rich-text": RichTextExample,
  "upload-field-status": UploadFieldStatusCardsExample,
  "popup-long-title": PopupLongTitleExample,
  "launchpad-fullscreen": LaunchpadFullscreenExample,
  "phone-number-input": PhoneNumberInputExample,
  "combobox-multi": ComboboxMultiExample,
  "table-filter-spread": TableFilterSpreadExample,
  "quick-actions": QuickActionsExample,
  "reveal-id": RevealIdExample,
  "breadcrumb-back": BreadcrumbBackExample,
  "notification-dock": NotificationDockExample,
  "nova-logo": NovaLogoExample,
  "logo-intro": LogoIntroExample,
  "sortable": SortableExample,
} satisfies Record<string, ComponentType>;
