# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Upgrading from any earlier version? See [`demo/docs/pages/migration-v2.mdx`](demo/docs/pages/migration-v2.mdx) for the one upgrade path: run the codemod, then the few things it cannot decide.

## [Unreleased]

### Added

- **`BrandProvider`** and **`useBrand()`**: set a client's name and logo once, and `NovaLogo`, `LoginScreen`, `ErrorScreen`, the brand `Sidebar` and `LogoIntro` present that brand instead of NOVA CREATE HUB. Logos take one URL or one per surface. `NOVA_BRAND` and `resolveBrand()` expose the default and the fallback rules.

### Changed

- **Client colours**: the brand `Sidebar`, `LoginScreen` panel, `HeroBanner`, `CalendarDisplay` selection and `Launchpad` tiles now read the theme tokens (`primary`, `primarySurface`, `onPrimarySurface`, `primaryLight`, `secondary`) instead of fixed colours, so `novaTheme()` rebrands them.
- **Badge**: `variant="navy"` is now `variant="brand"`.
- **Tailwind colours**: `brand-gold`, `brand-gold-text` and `brand-gold-foreground` are now `brand-accent`, `brand-accent-text` and `brand-accent-foreground`.
- **LoginScreen**: no default footnote. The demo login page no longer shows the help and policy links.

## [1.0.1] - 2026-11-30

### Changed

- **Palette**: the library now follows the NOVA CREATE HUB logo. Primary colours and brand surfaces are black and white (`--nova-primary` is `#111` in light and `#f5f5f5` in dark), and the logo's orange is a sparing accent (`--nova-secondary` is `#ec6418` in light and `#f5813c` in dark). Selected and range states use a faint orange tint. Status colours (info, success, warning, error) are unchanged.
- **LoginScreen**: a near-black panel with a white heading and a white sign-in button with black text.
- **AppHeader**: the plain header's title uses the text colour instead of the accent.
- **Launchpad**: app tiles use black, graphite and orange gradients.
- **ErrorScreen**: the illustrations are recoloured to black, white and orange.

### Removed

- **Adinkra artwork**, from the whole library: the `LoginScreen` pattern (`patternImage` now has no default), the `Sidebar variant="brand"` mosaic, the `Launchpad` symbol strip with its `showBrandStrip` prop, and the sixteen `MetricCard` watermarks with the `MetricCardMark` type. `mark` now takes only your own element; a soft card draws no watermark by default.
- **HeroBanner artwork**: the eight bundled building images. `images` now defaults to none, which shows the dark gradient alone.

## [1.0.0] - 2026-11-30

The first release of `@nova-create-hub/components`. It continues `@clet-gsl-dev/components` 2.8.1: the library now belongs to NOVA CREATE HUB and is renamed throughout, and its version numbering starts again at 1.0.0. Entries below this one are the history of `@clet-gsl-dev/components`. This is a clean break: no old name keeps working, so every app must migrate.

### Migration

- **Package**: install `@nova-create-hub/components` from the `nova-create-hub/components` repository. It replaces `@clet-gsl-dev/components` and the `@rfdtech/components` import alias. Change every import to `@nova-create-hub/components`.
- **CSS tokens and classes**: `--clet-*` and `--gsl-*` are now `--nova-*`, and `.clet-*` and `.gsl-*` are now `.nova-*`. Theme and setting attributes are now `data-nova-*` (for example `data-nova-theme`, `data-nova-version`, `data-nova-font-size`). The `gsl` aliases are gone.
- **APIs**: every `Clet*`/`clet*`/`CLET_*` and `Gsl*`/`gsl*`/`GSL_*` export is now `Nova*`/`nova*`/`NOVA_*`. Examples: `cletTheme()` is now `novaTheme()`, `CletLogo` is now `NovaLogo`, `CletVersion` is now `NovaVersion`, `CLET_VERSIONS` is now `NOVA_VERSIONS`. The duplicate aliases `gslTheme`, `GslVersion` and `LATEST_GSL_VERSION` are removed.
- **CLI and AI tooling**: the `rfdui` command is now `novaui`, the MCP server id `rfdtech-ui` is now `nova-ui`, and `RFDUI_SKIP_SETUP` is now `NOVAUI_SKIP_SETUP`. Run `pnpm exec novaui setup` again so the tool configs point at the new server.
- **Defaults**: `ErrorScreen` and `NovaLogo` name NOVA CREATE HUB in their default copyright, wordmark and alt text. `LoginScreen`'s default title and subtitle are now generic NOVA CREATE HUB copy. `NovaLogo` and every component that shows the mark use the NOVA CREATE HUB artwork.
- **`LoginScreen` artwork**: the default background photo is removed. Without `backgroundImage` the left panel is plain navy; pass your own image to keep a photo.

## [2.8.1] - 2026-11-26

### Migration

These change what an app renders. Check each before upgrading.

- **[AppLayout](/docs/app-layout)**: `AppBody` now renders the page's `<main id="main-content">`. Remove any `<main>` an app renders inside `AppBody` (use a `div` or `section`), or the page has a main inside a main and fails axe `landmark-main-is-top-level` and `landmark-no-duplicate-main`. [ErrorScreen](/docs/error-screen) does this itself: inside `AppBody` it renders a labelled `<section>`, and its new `as` prop (`"main"` or `"section"`) picks the element anywhere else.
- **[DateSelector](/docs/date-selector)** and **[DateRangeSelector](/docs/date-range-selector)**: the field reads `30 Nov 2026` where it read `Nov 30, 2026`, because the default `locale` is now `"en-GB"`; the default `formatOptions` (`{ day: "numeric", month: "short", year: "numeric" }`) are unchanged. Consumer tests and e2e selectors that match the old text break. Pass `locale="en-US"` to restore the old text. [CalendarDisplay](/docs/calendar-display) month and day names follow the same `"en-GB"` default; `locale="en-US"` restores them too.
- **[DateRangeSelector](/docs/date-range-selector)**: the two ends of a range are joined with `" to "` (`1 Nov 2026 to 22 Nov 2026`) in the field and in the footer summary. The field used an em dash (U+2014) between spaces and the summary `" - "`. The new `separator` prop sets another join, such as `separator={" \u2014 "}` for the old field text. One value sets both places, so the summary's old `" - "` cannot be kept beside it.
- **[BulkImportModal](/docs/bulk-import-modal)**: `getFieldExampleValue` returns `""` instead of an em dash (U+2014) for a field with no example. Code that tests for the dash should test for the empty string.

### Added

- **[AppLayout](/docs/app-layout)**: the page has landmarks and a skip link. `AppBody` renders the one `<main id="main-content">`, `AppHeader` renders a `<header>` (banner), and the first Tab press shows "Skip to main content", which moves focus into the main content. `mainId` and `skipLinkLabel` change the id and the text. Closes #165.
- **[Launchpad](/docs/launchpad)**: every tile under "All" has an arrange menu that moves it a place left or right or into a folder, with one press per step and no dragging (WCAG 2.5.7). Open it from the round button on the tile, or with Shift+F10 or the Menu key. Moves made from the menu or with Alt and the arrows are announced to screen readers.

### Changed

- **[DateSelector](/docs/date-selector)**, **[DateRangeSelector](/docs/date-range-selector)** and **[CalendarDisplay](/docs/calendar-display)**: dates are British by default, as ApprovalChain writes them. The field reads day, short month, year (`30 Nov 2026`) and month and day names are `en-GB`. `locale` and `formatOptions` still set another form. A range reads `1 Jun 2026 to 18 Jun 2026`, in the field and in the summary under the calendars; `separator` sets another join. See Migration.
- **[ErrorScreen](/docs/error-screen)**: inside `AppBody` the screen renders a `<section>` named by its heading, so the page keeps one main landmark. `as` sets the element.
- **[Modal](/docs/modal)** and **[Popup](/docs/popup)**: at every size the body scrolls and the header and actions stay in view, as at `size="max"`; longer content no longer carries Save and Cancel off screen. The close button is centred on the title's first line from the padding, so it stays level with the title on a phone and wherever an app changes the padding, and a long title wraps before it.
- Dependencies: the minor and patch group (Tiptap 3.35, pdf.js 6.5.438, Vite 8.3.8, Playwright 1.65.1, axe-core 4.14.1, Oxlint 1.94 and others), jsdom 31 and @hookform/resolvers 7. jsdom 31 takes its canvas from `@napi-rs/canvas` in place of `canvas`.

### Fixed

- **[DateRangeSelector](/docs/date-range-selector)**: on a phone, where the two calendars stack, the picker is never taller than the room beside the field; the calendars scroll and Apply and Cancel stay in view.
- **[DateSelector](/docs/date-selector)**: on a short window the calendar keeps 8px from the screen edges and is never taller than the room beside the field; it scrolls, and the month arrows and Apply and Cancel stay reachable.
- **[BulkImportModal](/docs/bulk-import-modal)**: a template column with no example shows an empty cell instead of an em dash.
- **[Checkbox](/docs/checkbox)**: a mixed box (`checked="indeterminate"`) draws a dash on the filled box instead of a tick.
- **[RevealId](/docs/reveal-id)**: a copy is announced once. The copy button keeps its name; the status message says the value was copied.
- **[Launchpad](/docs/launchpad)**: Alt+Left on a directorate tab no longer sends the browser back a page.

## [2.8.0] - 2026-11-25

### Added

- **[Launchpad](/docs/launchpad)**: an app can carry its `directorate`, and the Launchpad shows one tab per directorate among the systems the reader can open. The reader's tile order, folders and seen systems are saved in a cookie on the site's parent domain, with a copy in localStorage, so every app under that domain shows the same layout; `userKey` keeps one layout per reader.
- **[Launchpad](/docs/launchpad)**: `count` shows the alerts or actions waiting in a system, capped at 99+, and a system the reader has not had before is marked New until it is opened. `badge` stays the tile's text label, such as the reader's role there.
- **[Launchpad](/docs/launchpad)**: press and hold a tile to move it. The held tile lifts, its neighbours glide to make room where the pointer rests, and it settles into place on release; Alt with the left and right arrows moves a tile from the keyboard. Resting a system on the middle of another makes a folder, which opens in place, can be renamed by pressing its title, and gives a system back through its remove control. There are no folders until the reader makes one. Tiles arrive with a staggered entry and shrink and fade under the tab strip and the blurred edges as the grid scrolls. The brand strip also closes the popover.
- **[RevealId](/docs/reveal-id)**: an identifier (a record id, an event id, a hash) kept off the page until asked for, then shown as selectable text with a copy button in place of a read-only field.
- **[LogoIntro](/docs/logo-intro)**: the CLET seal drawn as a portal opens, then held with an orbiting arc for a full-screen wait.
- **[CletLogo](/docs/clet-logo)**: the CLET seal and lockup issued by the library, in the variant that reads on a light page, a dark page or a photograph. Apps use it in place of their own logo file.
- **[NotificationDock](demo/docs/pages/app-header.mdx)**: a notifications row docked at the bottom edge of the page that grows upward into a panel. The row carries a bell that calls `onActivate`, the unread count and a label; the chevron opens it to the top of the page and the content scrolls inside. `expanded`, `defaultExpanded` and `onExpandedChange` cover controlled and uncontrolled use, Escape closes it and returns focus to the chevron, and `noAnimate` drops the height and fade motion.
- `BreadcrumbBack` puts a compact Back control and a dot at the start of a trail, and `Breadcrumb tone="on-photo"` makes the trail read light over a dark photograph. Apps no longer restyle `Button` or the breadcrumb's parts to get either.

### Changed

- Launchpad tiles and folders share one corner radius, `--clet-launchpad-tile-radius`.
- LoginScreen, ErrorScreen and the brand Sidebar carry the current CLET seal, each in the variant with the strongest measured contrast on its surface: white on the login photograph, navy-edged on a light page, gold-edged on a dark page and on the navy sidebar.
- **[PhoneNumberInput](demo/docs/pages/phone-number-input.mdx)**: the empty number box shows an example number of the selected country ("23 123 4567" for Ghana) and changes with the country, instead of a fixed US number. `placeholder` sets your own; `placeholder=""` shows none.
- **[Combobox](demo/docs/pages/combobox.mdx)**: a multi-select trigger names the chosen options ("SMS, Push, Siren") instead of "Selected: 3 options". Labels past the trigger's width collapse into "+N", and the accessible name keeps all of them. `selectedLabel` still overrides it.
- **[TableFilter](demo/docs/pages/table.mdx)**: the reset reads "Clear filters" and is a small secondary Button, in the popover header and in the spread row, instead of a lowercase red "clear" link.
- **[QuickActions](demo/docs/pages/quick-actions.mdx)**: on screens 640px wide or less the tiles fill the row, two across or one where two do not fit.
- **[AppHeaderNotificationItem](demo/docs/pages/app-header.mdx)** and **[AppHeaderNotificationGroup](demo/docs/pages/app-header.mdx)**: `icon` places a leading icon, and a row or group with no icon draws the notification bell instead of leaving an empty gap.

### Fixed

- **[Sortable](/docs/sortable)**: a row with a `SortableHandle` is no longer itself a button. The handle carries the drag control and its keyboard instructions, so buttons inside the row (edit, remove) stay reachable by keyboard and screen readers.
- The focus ring of a control is no longer cropped where a scroll box sat flush against it: the first and last control of a TableFilter popover, and Sidebar links and group headings inside the scrolling rail.
- **[AppHeaderNotificationItem](demo/docs/pages/app-header.mdx)**: the time reads in the secondary text token, so it clears WCAG AA at 10px instead of 2.45:1 on the unread surface.

## [2.7.2] - 2026-11-13

### Fixed

- Sorts in the MCP server, the release and theme-token scripts and the rule tools pass an explicit comparator. Output order is unchanged.

## [2.7.1] - 2026-11-08

### Fixed

- Input's existing trailing slot fits unit words and wider controls without consumer overrides of library CSS. Leading icons and trailing SVG icons keep their 20px size; the input retains its ref and field association.

## [2.7.0] - 2026-11-07

### Changed

- CI compares public exports with the latest published stable release: new or removed runtime exports select a minor release; other fixes select a patch. It reports component and hook counts, rejects major-version floors and stamps the package version only in the runner.
- The What's new demo collection is curated per minor release. Update its version, series, previous-series baseline and entries together in source. Automatic package publishing leaves demo content unchanged.
- Publish runs for dev and main use separate queues, so a new dev push cannot cancel a pending main release.

### Fixed

- Runtime CI shards now have a ten-minute job limit; the five-minute limit could cancel a passing suite before GitHub recorded its result.
- After a failed upload, later commits skip its reserved, unpublished tag and take the next free patch in the selected series. Main rejects older or diverged heads; retries on the original SHA must retain their reserved version. Preview and publish both read registry versions. Tags stay immutable.
- Main also rejects retries older than any unpublished stable tag, preserving reserved release history before uploads complete.
- A registry 404 stops release planning before any version stamp or tag creation. Automatic publishing does not infer first publication from token-limited package visibility.
- The 2.7.0 upgrade guide explains that existing caret ranges can install the release automatically and tells portals to pin their current direct or transitive components version until migration checks pass.
- FieldControl around a wrapper gives the field's id, invalid state and descriptions to its first rendered control. Icons are skipped regardless of minification or memo wrappers; hidden inputs and hidden subtrees are skipped too. Widget containers take their accessible name from FieldLabel through `aria-labelledby`. Existing wrapper refs, classes and control descriptions are preserved.
- FieldControl preserves Tooltip and other single-child wrappers, typed values, focus and keyed switch state when the first control changes, and each control's own invalid state when the Field is valid.
- FieldControl keeps static siblings free of list-key warnings. Opaque wrappers containing elements, such as Tooltip around an Input, defer label assignment until hydration; text-only content such as Badge remains transparent.
- When DOM lookup finds an earlier app control, FieldControl retires the speculative render-time assignment and restores the later control's original id, invalid state and descriptions. Repeated control changes preserve caller-owned attributes.
- Wrapped native and standard library controls retain their label, invalid state and descriptions in server-rendered HTML when reachable through host elements or fragments. Opaque custom controls rely on hydration for their final association. UploadField, OtpInput and Textarea retain their invalid styling through FieldContext. UploadField's id names its file input; OtpInput's id names its first cell.
- PhoneNumberInput sends id and ARIA attributes to its telephone input, keeping the country selector separate. RadioGroup accepts FieldControl's id and validation attributes and takes its accessible name from FieldLabel. Nested fields and control scopes keep separate ownership, preventing competing observers from repeatedly replacing an input's id.

- Focus reveal also handles physical scroll clamping at either end, keeping the edited row visible below the sticky header.
- Large-file row viewports preserve focused inputs during native focus reveal and caret scrolling. Page, arrow, Home and End keys work from row checkboxes and the focusable viewport without scaling small movements into skipped rows.
- Migration, add-hero, MCP setup and static rule checks recognize existing legacy package installs as well as the canonical name. Codemods retain the installed import identity; generated MCP configs use upgrade-stable linked paths. New producer examples continue to use the canonical package.

### Fixed

- TableSearch cancels stale debounced input after an external URL reset, preserving the cleared search and page instead of writing the old request back.
- Table URL writes compose: two hooks writing in one tick both land, and a write never carries forward once the location has moved, or, on a data router, once a blocker held it. With react-router, writes start from the router's or history's live location on this page's path, so a consumer navigation in the same handler is kept; on a data router a write made while a navigation to the same path is loading starts from that navigation. An adapter injected with setRouterAdapter under a react-router router shares that router's coordination, pending navigations and blockers included, unless it sets `sharesRouterLocation: false` because its params come from its own store; useReactRouterAdapter's value declares it, so wrappers that spread it keep it. A stable adapter setter gets a stable coordinated setter. Under RouterAdapterProvider, or for an adapter that keeps its own store, tables compose their writes and hand the adapter finished params; a write the adapter reports as refused, by returning `false`, does not carry into the next one. The search string identifies the location, and these adapters cannot report a pending navigation or a blocked write. useTableSearchReset cancels a table's unsaved search edit before a custom URL reset; setSearch and resetAll cancel it themselves, and setFilters keeps the text being typed. A navigation the table did not write that changes the search drops an unsaved edit it does not carry; text typed while it loads is kept. While a navigation to another path loads, or a blocker holds one, an unsaved edit is not written, so it cannot cancel that navigation. If the reader stays on the page, including when the blocker unmounts, it is written then; if they reach another page, it is dropped. A blocked write sends the input back only when it would have changed the search; a write the reader lets through lands as the table's own. The table setters keep their identity while a navigation loads.
- A failure Reset that does not change the URL keeps the committed search in the input.
- Home and End in a text cell whose caret is already at that end no longer scroll the whole list to its first or last row, which unmounted the row and dropped focus. The table moves the caret itself and scrolls a long value so the caret stays in view, since macOS browsers scroll the list on these keys.

### Removed

- useSearchParamWriter. The router adapters compose pending writes themselves.

### Changed

- Keep the inline upload plus action transparent like Delete, including invalid fields, and use the canonical package name in demos and integration examples.

### Fixed
- BulkImportModal can scroll through Excel's maximum 1,048,575 data rows and multi-million-row CSV data without exceeding browser layout-height limits. Fixed-height validation rows use a bounded viewport window instead of a measurement cache per record. Wheel distance, input editing, selection, file cells and text-size changes retain their existing behavior; no public API or installation change is required.

### Added
- Retryable Table request failures with reset/recovery controls, unknown totals and disabled paging.
- Controlled manual server sorting and router-independent Pagination using the table pager.
- External quick-action links and visible, keyboard-accessible unavailable reasons.

### Fixed
- Changing a URL-backed table sort returns to page one without sorting or slicing server pages.

### Breaking

- Custom router adapters receive table writes as finished `URLSearchParams` unless they set `chainsUpdaters: true`. An adapter whose `setSearchParams` chains updaters, as React's `setState` does, must set it to keep a write it queued through its own setter in the same tick as a table write; without it, that write is replaced. See Coordination flags in the router adapter docs.
- An adapter injected with `setRouterAdapter` under a react-router router now builds table writes from that router's location by default. An injected adapter whose params come from its own store must set `sharesRouterLocation: false`; without it, its writes take the router's params and lose its store's other keys.
- An adapter's `setSearchParams` may return `false` when it refuses a write (for example a guard dropping a write from a table that has gone). Tables then build the next write without it; a refusal the adapter does not report is still carried into the next write.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: in multiple-file mode, a new pick or drop appends to the current selection. Use the filename's Replace file action to replace one attachment; the other files stay selected. `onChange` reports the complete next selection, so consumers remove any manual append wrapper and keep `fileStatuses` aligned with that value. BulkImportModal's attachment adapter is updated accordingly.
- **Icons**: every icon in the library is Phosphor (`@phosphor-icons/react`), and `lucide-react` is no longer a peer dependency. **[StatIcon](demo/docs/pages/stat-icon.mdx)** takes a Phosphor icon component (`icon={TrendUpIcon}`) instead of a Lucide one. The library's repo rule `no-lucide-icons` refuses a `lucide-react` import or declaration at pre-push.
- **Peer dependencies**: `@radix-ui/react-alert-dialog` and `@hookform/resolvers` are no longer peers. The library imports neither.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: the theme toggle is gone from the popover header, with its `hideThemeAction` and `themeAction` props. Light and dark are switched from the header's accessibility panel.
- **[DashboardPage](demo/docs/pages/dashboard-page.mdx)**: one notice, under the header. The bottom notice slot is gone, so nothing renders a notice under a dashboard's last card.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: a failed file card shows "Try again" only when its status sets `retryable: true` and `onRetry` is passed. With `onRetry`, `fileStatuses` is typed `UploadFieldRetryableFileStatus[]`, so every failed status must say `retryable: true` (a network failure or a 5xx) or `retryable: false` (a refusal of the file itself, where the card shows the reason and the person removes or replaces the file). A field that passes `onRetry` with statuses that leave `retryable` off no longer compiles, instead of losing the button without a word.

### Added

- **[Launchpad](demo/docs/pages/launchpad.mdx)**: `presentation="expanded"` opens every supplied app directly in the existing rounded, inset Modal through `open` and `onOpenChange`. `presentation="fullscreen"` fills phones only and keeps the inset Modal on desktop. Unavailable tiles are grey with an optional accessible `disabledReason`, and do not show badge overlays. `triggerAsChild` composes a caller's button without replacing its accessible name, sizing or handlers. `hideTrigger` and `returnFocusRef` support controlled entry from a surrounding page.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: Add another file, a Replace file hint on filename hover or focus, and an eye before Remove or Cancel. The eye opens RecordPreview internally. Optional `labels` translates built-in attachment prompts, validation messages, formatting and action names with English defaults.
- **[Modal](demo/docs/pages/modal.mdx)**: optional `closeLabel` localizes the Close button's accessible name, including UploadField's refusal dialog. `onOpenAutoFocus` controls initial focus without losing the opener used for focus return.
- **[Worksheet](demo/docs/pages/worksheet.mdx)**: a read-only `Workbook` (sheets of columns and rows) drawn as an Excel worksheet in outline view. A title bar with the file name and a read-only badge, a name box and `fx` formula bar that shows a cell's raw value or its formula (`=SUM(B13:B15)`), column letters with filler columns past the data, row numbers, merged and centred title rows, and a frozen header. Level buttons `1` and `2` show totals only or every line, and each section folds to its subtotal with row numbers keeping their gap, as in Excel. Accounting figures show two decimals, negatives in brackets and the error colour, a rule above subtotals and a double rule under the total, and a data bar scaled to the column's largest amount. Click, Shift+click and the arrow keys select a range; the status bar shows its Average, Count and Sum. Sheet tabs switch sheets. `labels` and `locale` translate the copy and figures; `columnLetter` helps build formulas. It renders a workbook and never writes an .xlsx file.
- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)**: a `"sheet"` document type. `workbook` (or a `documents` entry with one) opens a read-only Worksheet in the canvas beside PDFs and images, with the toolbar name and previous/next navigation. Download appears only when the real file is also given as `src` or `file`, such as the backend's `.xlsx` export. `worksheetLabels` translates the worksheet.
- **[Banner](demo/docs/pages/banner.mdx)**: `actions` takes one or more buttons that act on the message ("Upload payment evidence", "Pay now"), shown at the right with the dismiss and moved under the text on a narrow banner. `classNames.actions` styles the row.
- Repo rules enforce gaps between ListItem tiles and bounded, masked dashboard worklists.
- **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: `hideHeader` leaves out the brand row (logo, wordmark and `navItems`), for an error page shown inside an app shell whose header already carries the brand.
- **[Textarea](demo/docs/pages/form.mdx)**: `richText` edits formatted text with a toolbar for two heading levels, bold, italic, underline and bulleted and numbered lists. The value is HTML, read through `onValueChange` or `onChange`, so `react-hook-form`'s `register` works as before: `defaultValues`, `reset` and `setValue` show in the editor, and leaving it is a blur. `readOnly`, `required`, `autoFocus`, `maxLength`, `showCount`, `FieldControl`'s `aria-invalid` and `aria-*`/`data-*` attributes apply as on a plain textarea; the limit and count are characters of text. The editor (Tiptap) loads only when a rich text field first renders. `richTextLabels` names the buttons for a translated interface. `onValueChange` also reports plain text in the ordinary mode.
- **[RichTextContent](demo/docs/pages/form.mdx)**: shows HTML saved by `Textarea richText`, rebuilt from its short list of tags with every attribute removed; `sanitizeRichText` returns the same cleaned string, and `isEmptyRichText` tells a required-field check that an emptied editor holds no words.
- **`rfdui check`**: runs the CLET Kit standards on any app built with `@rfdtech/components`, without CLET Kit: 92 rules bundled with the library covering notices, cards, tabs, tables and filters, dashboards and metric cards, pickers and forms, copy, accessibility and server-side filtering. `rfdui migrate` applies the standards with one right answer (no bordered cards, no `Tabs` variant, `primary-destructive` buttons, soft metric cards with no icon, three or more filters in the popover); `--preserve` skips them. See the [migration guide](demo/docs/pages/migration-v2.mdx).
- **`rfdui migrate`**: covers every breaking change from 2.0.0 on. It now rewrites the old `Badge` variants and adds `variant="neutral"` where none was set, removes the retired props of `LoginScreen`, `HeroBanner`, `ConfirmPopup`, `Card`, `Modal`, `ModalContent`, `ModalFooter` and `ProfilePopover`, maps old `Popup` sizes, `AppHeaderProfile variant="basic"` and `DashboardPage notices={{ top }}`, and deletes `AppBreadcrumb`. It reports the changes that need a decision with a file and line. See the [migration guide](demo/docs/pages/migration-v2.mdx).
- **[AppHeaderNotifications](demo/docs/pages/app-header.mdx)**: an optional view-all link pinned under the list, in view however far the list scrolls. `onViewAll` or `viewAllHref` adds it, `viewAllLabel` sets its text (default "View all notifications"), and pressing it closes the panel.
- **[AppHeaderAccessibility](demo/docs/pages/app-header.mdx)**: `placement="floating"` floats the control at every screen size, inside or outside `AppHeader` and `AppLayout`; `placement="header"` keeps it in the bar on a phone. A floating button rests at one of six snap points, the corners and the middle of the left and right edges, and glides to the nearest one when released. Its panel opens away from that edge. `defaultAnchor` sets where it starts (default `bottom-right`). The top row sits under a pinned app header so the button never covers its actions.
- **[AppHeaderAccessibility](demo/docs/pages/app-header.mdx)**: `hideAppearance` leaves out the Light, Dark and System tabs, for an app whose theme is pinned.
- **Tailwind text size**: `@rfdtech/components/tailwind-text-scale.css` scales Tailwind's type steps (`text-xs` to `text-9xl`) by the text size setting, so an app's own utilities grow with the library's type.
- **[DateSelector](demo/docs/pages/date-selector.mdx)**, **[DateRangeSelector](demo/docs/pages/date-range-selector.mdx)** and **[TimeSelector](demo/docs/pages/time-selector.mdx)**: `aria-label` and `aria-labelledby` name the trigger and keep the picked value in the name, so a filter labelled "Submitted from" reads "Submitted from: 12 Oct 2026" once a date is picked instead of only the date. `id` and `aria-describedby` go to the trigger as well, and DateRangeSelector takes `name` like the other two. On DateRangeSelector these props had been accepted and dropped.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: `error` shows why the last sign-in failed as an error toast, each time it is set, and brings the sign-in button back. It needs the app's `Toaster`; the panel no longer has to carry the message in its footnote.
- **[TableFilter](demo/docs/pages/table.mdx)**: `popoverLabel` names the filter popover when it should differ from the trigger.
- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)**: floating zoom out, zoom in, reset and full screen controls over a PDF or image, also in [RecordPreview](demo/docs/pages/record-preview.mdx). Zoom runs from 50% to 400% and PDF pages re-render sharp at each step; full screen fills the screen with each page held to a readable width. `controls={false}` turns them off, and `+`, `-` and `0` zoom from the keyboard.

### Changed

- **BulkImportModal**: batches mapping and validation, reuses indexed validation state, and reads Excel in a bundled worker when supported. Existing props, callbacks, file fields and edit-triggered validation are preserved. No separate worker package or application registration is needed. Extremely large tables can still exceed browser scroll-height limits; that scrolling correction is deferred.
- **Optional MCP tooling**: the server SDK is now an optional peer instead of a UI runtime dependency. UI-only consumers do not need its Express dependency chain. Install `@modelcontextprotocol/sdk` only in projects that run `components-mcp` or `rfdui mcp`; both commands explain the missing opt-in dependency. This does not change BulkImportModal's bundled worker or require a separate worker package.

- Development checks keep the exhaustive accessibility matrix, repository/UI rules and bundle budgets local. CI runs runtime tests once across two shards, checks type contracts separately and uses parallel validation jobs with five-minute budgets.

- **[Launchpad](demo/docs/pages/launchpad.mdx)**: directly opened expanded directories leave less space above the apps and focus the title on entry. Phones keep three apps per row, with square icons that fit their columns. Tab reaches the first app and Shift+Tab reaches Close. App tiles keep their normal keyboard focus ring; the stronger ring still follows Strong focus.
- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: spreadsheet previews use Worksheet, including sheet tabs, keyboard cell selection and typed finite Excel numbers. Existing string `sheets` content remains supported; the 16 MiB local decode limit and 500 displayed rows per sheet remain in place.
- **[AppHeaderAccessibility](demo/docs/pages/app-header.mdx)**: an open floating panel replaces its accessibility circle with two equal circles: Hide followed by Close in a horizontal row at the original floating anchor. Hide tucks the control against its edge; Close, Escape or an outside click closes the panel. Header placement is unchanged, and the transition respects reduced motion.
- **Dependencies**: consolidate the pending dependency updates on the current release baseline. Update the MCP SDK, React Hook Form and its Zod resolver, virtual scrolling, spreadsheet reader and build tools. Oxlint and its plugins stay pinned together; consumer peer ranges are unchanged.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)** and **[AppHeaderProfile](demo/docs/pages/app-header.mdx)**: the role under the name in the header reads whole. It widens the trigger past the name up to 200px (scaled with the text size) and wraps onto a second line past that, instead of being cut to the name's width ("DTI Administ..."). On a phone the trigger still folds to the avatar.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: choosing an item closes the menu.
- **Backdrop**: [Modal](demo/docs/pages/modal.mdx), [Popup](demo/docs/pages/popup.mdx), [ConfirmPopup](demo/docs/pages/confirm-popup.mdx), [Dialog](demo/docs/pages/dialog.mdx), [Sheet](demo/docs/pages/sheet.mdx), [Command](demo/docs/pages/command.mdx), the mobile [Sidebar](demo/docs/pages/sidebar.mdx) drawer and the [AppHeader](demo/docs/pages/app-header.mdx) popovers now share one internal backdrop: the same dim, the same light blur (`--clet-overlay-blur`, 4px) and the same fade, instead of seven separate overlays. It is not exported. With the header search results open, the page and the header are dimmed and blurred alike, and only the search field and its results stay lit. `backdrop="blur"` on a Modal still marks a lock, which hides the page and sits above toasts and menus.
- **[Badge](demo/docs/pages/badge.mdx)**: chips have no border. A tinted fill and the variant's text colour carry the meaning, with a stronger tint in dark mode. Every pair keeps at least 5.5:1 contrast in both themes.
- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: the document sits on the same tinted surface as a panel Card, with the pages inset and rounded, so the preview reads as its own area in light and dark mode.
- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)**: the toolbar is hidden by default, so the viewer renders only the document. Pass `showToolbar` to show the name and download control; a gallery of several documents keeps it for previous and next.
- **Package**: the ESM entry (`import` of `@rfdtech/components`, and `module`) is `dist/modules/index.js`, one file per source module, instead of the single-file `dist/index.js`. An app's bundler keeps only the components it imports and places each in the chunk that uses it, so a lazy page's components load with that page. Importing Button alone from the entry is about 1 KB. `require` still resolves to `dist/index.cjs`, `dist/index.js` still ships, and the stylesheets are unchanged. `check:treeshake` holds the new entry to an 8 KB budget for a Button-only import.

### Fixed

- **MCP setup**: tool-specific skills, pointers and rules still refresh without the optional SDK. Only server configuration depends on SDK availability; existing entries remain unchanged with an explicit startup prerequisite warning.

- **PR review corrections**: custom time formatting replaces granular defaults, compound Field controls do not inherit duplicate trigger IDs, and export filenames use the same Accra clock as PDF metadata. Equivalent validation schemas no longer cancel in-flight work; unexpected parser/mapping errors retain the user-safe message. MCP setup reports its optional SDK prerequisite before writing server configuration.

- **TimeSelector, ApprovalChain and PDF exports**: use the 00-23 clock and Africa/Accra by default. TimeSelector keeps wall-clock values stable across formatting zones and retains explicit 12-hour mode; ApprovalChain accepts an explicit decision timestamp zone and hour cycle.
- **rfdui migrate**: adopt mode drops MetricCard icons without overlapping a legacy adornment rewrite. Preserve mode moves the icon once. Headers containing wrappers or expression slots are flagged for manual inspection instead of receiving duplicate search or notification controls.

- **Downloads**: retain CSV, Excel and PDF object URLs for a bounded grace period after requesting a download instead of revoking them immediately, including DocumentViewer A4 downloads.
- **Field controls**: DateSelector, DateRangeSelector, TimeSelector and Combobox preserve Field label association, description/error IDs and invalid state on their interactive trigger. Standalone controls retain their explicit accessibility props.
- **Next.js entry**: expose the Launchpad component family through `@rfdtech/components/next`, keeping React Router outside that entry. The React Router root entry and public leaf imports retain their existing behavior. The legacy Next declaration now follows the actual Next runtime exports.

- **Launchpad**: composed triggers fill their available width and keep their own accessible name without the default icon tooltip.

- **BulkImportModal**: processing covers the complete step without underlying controls showing through. Validation actions sit beside the heading, and footer actions align to the right.
- **UploadField**: multiple inline field backgrounds add files; each card replaces only its own file. Filename text has no duplicate keyboard stop beside the named Replace action.

- **UploadField**: inline selections use Add, Replace, Preview and Remove icons inside the attachment card, with card clicks replacing that attachment. They hide the empty upload icon; Preview stays available on disabled fields, and uploading files cannot be replaced before cancellation.

- **[UploadField](demo/docs/pages/upload-field.mdx)**: a disabled field also disables Try again, preserving its disabled state during a retryable failure.
- **Avatar**: initials are built from letters only. A bracketed aside is skipped and punctuation separates words, so "HRM Onboarding (system)" reads "HO" instead of "H(", and "Mary-Jane Watson" reads "MW". Letters from any script count, and a decomposed accent stays on its letter ("Élodie Durand" reads "ÉD"). A name with no letter ("123", an emoji, an empty string) or no name at all (`undefined` or `null`, which had crashed the page) shows the person icon instead of a blank circle. Each initial is one letter however it uppercases ("ßtraße Weg" reads "SW", not "SSW"), a Thai or Lao vowel written before its consonant is skipped ("สมชาย ใจดี" reads "สจ"), and two Arabic-script initials stay two letters instead of joining. The initials and icon avatars are now an image named after the person (`role="img"` with `aria-label`), as the photo already was through its alt text. **[ProfilePopover](demo/docs/pages/profile-popover.mdx)** and `AppHeaderProfile` hide that avatar where the name is shown beside it, so the trigger reads "Ama Mensah Registrar" instead of the name twice, and below 768 px the name is hidden from sight only, so it still names the trigger.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: a file refused for its type or size opens "File not accepted" with the reason and "Choose another file", instead of "Upload failed" with a "Try again" that could not succeed. Oversized files in a multi-file pick are named in the dialog rather than dropped without a word, and when several files are refused the dialog gives each reason once with the files refused for it, counting the names past five. The size limit is stated as it is, rounded down and never up: 1.5 MB reads "1.5MB", not "2MB", and 2.3 MB reads "2.3MB", not "2.29MB" from floating-point error. On a phone, "Choose another file" keeps one line, and a long file name with no spaces wraps instead of running past the dialog's edge.
- **[Combobox](demo/docs/pages/combobox.mdx)**: a server-searched list keeps the search box's focus and typed term while `loading` is set and `options` change. Setting `loading` had replaced the search box with the spinner after the first keystroke. The open popup and its list now take the control's accessible name, and the loading, empty and loading-more states are announced from a status region beside the list, since a listbox may own only options (WCAG 1.3.1, 4.1.2).
- **[TablePagination](demo/docs/pages/table.mdx)**: the results line reads "Showing 1-10 of 42" with a hyphen, and "No records" for an empty list, the CLET Kit pager's wording, instead of a dash with nothing on either side. A page past the end holds no rows, so it reads "Showing 0 of 42" instead of an inverted range such as "Showing 91-42 of 42", and Previous goes straight to the last page. The last page is `totalPages` when given. A page or page size in the URL must be a positive safe integer written in decimal digits; fractions, trailing text and unsafe integers fall back to the default. The pager caps a page size at its largest option. `useTablePagination` and `useTableState` cap only when `pageSizeOptions` is explicitly supplied, preserving custom sizes and defaults such as 200 when it is omitted. Pass the same options to the hook and pager to keep the fetched rows and results line in step. With `totalPages={0}` the page buttons come from `totalItems`, as the results line and arrows already did.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: phone titles wrap on their own row without hiding header actions, including at enlarged text sizes. Scrolled context stays within the header.
- **[AppHeaderAccessibility](demo/docs/pages/app-header.mdx)**: floating controls move to a clear side snap point when they cover form buttons or fields, including after a footer finishes animating. Temporary moves preserve saved positions, keyboard focus and drag/tuck behavior, and pause while the panel is open.
- **[Popup](demo/docs/pages/popup.mdx)**: long titles wrap clear of Close, with or without header actions and with compact padding. The header reserves space when the close button is shown.
- **[RoleSelect](demo/docs/pages/role-select.mdx)**: the current role cannot be chosen. A click or Enter on it does nothing and fires no `onClickRole`, and it stays reachable by keyboard and announced as current.
- **PDF exports**: embed Noto Sans regular and bold so Ghanaian names and currency symbols remain readable in report metadata, headings and cells.
- **FieldLabel**: `optional` reads as a separate word. The marker sat 1px from the label, so a field read "Note(Optional)".
- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)** and **[RecordPreview](demo/docs/pages/record-preview.mdx)**: a PDF page keeps its full height and scrolls. In RecordPreview, pages had been squeezed into the visible area and cropped, so a table's lower rows could not be reached. Hovering a PDF no longer raises a tooltip with the file name over the page, and the end of a PDF, image or SVG scrolls clear of the zoom controls, in a short viewer too. A file that fails to open drops the zoom controls, and a broken image says so. Padding no longer pulls an image's size away from the zoom reading, a `.svg` file previews as an image, selected PDF text stays visible, and text selection lines up on a rotated PDF page.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: the menu is a real menu. Every entry is a `menuitem`, the arrow keys, Home and End move between them, it opens on the first item, and Escape or Tab closes it and returns to the trigger. The person's name labels the menu and the email describes it; the trigger announces `aria-haspopup="menu"`. A `RoleSelect` inside it becomes a menuitem that opens its own list.
- **[Table](demo/docs/pages/table.mdx)**: row actions open a menu, not a dialog of buttons: `role="menu"` named "Row actions", each action a `menuitem`, the bulk actions a named group, with the same keyboard as the profile menu.
- **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: the heading takes focus on mount without drawing a focus box, even under an app's global focus style or strong focus. Keyboard focus on the buttons and links keeps its ring.
- **[BulkImportModal](demo/docs/pages/bulk-import-modal.mdx)**: date cells in an `.xlsx` file import as `YYYY-MM-DD`, so a `type: "date"` field accepts them. They had been turned into the browser's short date (`1/15/2024`, `15/01/2024`), which the field's own check refused on every row, and read in local time a date could come out a day early west of Greenwich. A cell that also holds a time imports as `YYYY-MM-DDTHH:mm:ss`. CSV files are unchanged.
- **[TableFilter](demo/docs/pages/table.mdx)**: the filter popover has an accessible name (WCAG 4.1.2). Its `role="dialog"` had none; it now takes the trigger's `aria-label` or `aria-labelledby`, and otherwise its own "Filters" heading.
- **`rfdui check`**: `app-header-complete` no longer takes a test for the app shell. It skips `*.test.*`, `*.spec.*` and `__tests__/` files and prefers the file that also renders `AppLayout`, so a test that renders a bare `<AppHeader>` no longer gets a search, notifications, Launchpad and ProfilePopover reported missing from a shell that has all four.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: after the sign-out confirmation closes, focus returns to the profile button. It had been lost, because the Sign Out row unmounts with the popover.
- **[Table](demo/docs/pages/table.mdx)**: an empty or error message in a table wider than the screen stays in view and wraps. It had been centred across the full scroll width and cut to one line, so on a phone most of it sat off screen.
- **[Tabs](demo/docs/pages/tabs.mdx)**: a horizontal strip wider than its space scrolls the active tab fully into view and fades the edge that has more tabs past it. The selected tab had been cut off at the edge with nothing showing the strip scrolls.
- **[SectionHeader](demo/docs/pages/section-header.mdx)**: on a phone the title and description wrap to up to three lines instead of cropping to one, so a long record title stays readable. Wider screens keep the single line.
- **[TimeSelector](demo/docs/pages/time-selector.mdx)**: the wheels scroll with the mouse wheel and touch inside a Modal, Popup or Sheet. The dialog's scroll lock had blocked them.
- **[Table](demo/docs/pages/table.mdx)**: in the header bar, the actions keep their full width and drop to a second line, right aligned, when the bar is too narrow for search and actions together, so spread filters no longer push past the card.
- **[Tabs](demo/docs/pages/tabs.mdx)**: the line indicator is measured against the list's own scale, so a tab list opened inside a scaling popover keeps its indicator in place once the animation ends.
- **[CountrySelector](demo/docs/pages/country-selector.mdx)** and **[PhoneNumberInput](demo/docs/pages/phone-number-input.mdx)**: the country list scrolls with the mouse wheel inside a Modal, Popup or Sheet. The dialog's scroll lock had cancelled the wheel.
- **Accessibility preferences**: saved choices apply as soon as `ThemeProvider` mounts, so a page that never shows the panel, such as a sign-in screen, honours them.
- **SignaturePad**: the ink follows a theme change when reduced motion is on; it is read again once the colour has settled instead of mid-transition.
- **Avatar**: initials are sized against their disc and keep normal letter spacing, so they no longer clip at the largest text size with wider text spacing.
- **AppHeaderAccessibility**: the Density option stored as `comfortable` is labelled Comfortable, not Roomy, and More options is a plain label and chevron with no filled background.
- **Toast**: a toast without a description keeps a single row.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: the page no longer scrolls sideways while the sign-in panel slides in, so no horizontal scrollbar flashes along the bottom edge.
- **Docs**: the What's new "Published" link opens the package on GitHub Packages, and the migration guide installs the update from there (`pnpm add @rfdtech/components@npm:@clet-gsl-dev/components@latest`), instead of the retired public npm package.

### Fixed

- **[AppHeaderAccessibility](demo/docs/pages/app-header.mdx)**: a floating button dragged, held still and then let go no longer counts as a throw and tucks itself into the edge. Only the movement in the last tenth of a second before release decides a throw.

## [2.6.1] - 2026-10-14

### Fixed

- Tabs: the sliding highlight no longer comes out narrower than the selected tab and shifted towards the centre when its list sits inside an opening popover, such as the Accessibility panel's Density control. It is measured without the popover's opening scale and measured again once the animation ends.
- Install setup: a workspace that installs the library more than once, as pnpm does when packages bring different peer sets, no longer fails with `chmod` ENOENT under `.ai/rfdtech-guidance`. Setup now takes a lock in `.ai/`, so only one run writes the guidance and AI tool configs at a time, and the others report that they were skipped.

## [2.6.0] - 2026-10-14

Moving from 2.5: run `npx rfdui migrate --path src --write`, then read the [Modal migration notes](demo/docs/pages/modal.mdx).

### Added

- **[Modal unsaved changes](demo/docs/pages/modal.mdx)**: `preventClose` is back on `Modal` and `ModalContent`. The close button, Escape and the overlay ask "Discard changes?" before closing, and `preventCloseTitle`, `preventCloseDescription`, `preventCloseConfirmLabel` and `preventCloseCancelLabel` set the wording. A `guarded: true` action, such as Cancel, asks too, and `useModal().requestClose()` gives a custom button the same behaviour.
- **[Modal wide size](demo/docs/pages/modal.mdx)**: `size="wide"` is a 1024px card for a table or a document check, between `default` (500px) and `max`.
- **[DashboardPage](demo/docs/pages/dashboard-page.mdx)**: a platform tool that draws a dashboard from data: header, a notice under the title, metrics, quick actions, rows of cards and a notice at the bottom.
- **Codemod**: `rfdui migrate` maps the 2.4 modal sizes to `default`, `wide` and `max`, deletes `ModalOverlay` and `returnFocusTo`, and reports what it cannot decide.

### Changed

- **[ScoreMeter](demo/docs/pages/score-meter.mdx)**: each band is its own rounded segment, with a 4px gap between neighbours.
- **Package**: `zod` is a required peer at `^4.0.0` and is no longer also listed as a dependency, since the components import it at runtime. `react-hook-form` is a required peer at `^7.55.0`, and `@hookform/resolvers` an optional peer at `^5.0.0`, the first versions that support zod 4.
- **Repo rules**: the form rules from CLET Kit run here too: `forms-use-react-hook-form`, `forms-validate-with-schema` and `validation-message-register`.

### Breaking

- **[Modal](demo/docs/pages/modal.mdx)**: these 2.5.1 removals are documented here as the 2.6 change they are. `ModalOverlay` is removed, because `ModalContent` draws its own overlay. `returnFocusTo` is removed, because focus returns to whatever had it when the modal opened. `ModalSize` is `"default" | "wide" | "max"`. The close button's accessible name is "Close", not "Close modal".
- **[Modal](demo/docs/pages/modal.mdx)**: the ignored props are removed: `ModalAnchor`, `Modal modal`, `ModalFooter layout` and the placement props on `ModalContent` (`side`, `align`, `sideOffset`, `alignOffset`, `collisionPadding`, `avoidCollisions`, `sticky`, `hideWhenDetached`, `arrowPadding`, `collisionBoundary`), with the `ModalDeprecatedPlacement` type.

## [2.5.1] - 2026-10-14

> 2.5.1 removed Modal props in a patch release. Apps on 2.5.0 should move straight to 2.6.0, which brings `preventClose` back and documents the rest.

### Added
- **Platform tools for dashboards**: [ChartCard](demo/docs/pages/chart-card.mdx) puts a chart's title, controls and view tabs in one header; [DashboardGrid](demo/docs/pages/dashboard-grid.mdx) lays a row of cards out at two thirds and one third or in halves, with equal heights, a lone card filling the row and an empty row removed; [StatIcon](demo/docs/pages/stat-icon.mdx) colours a metric icon by meaning; [RemoveButton](demo/docs/pages/remove-button.mdx) is the trash control of a removable list row; [ScoreMeter](demo/docs/pages/score-meter.mdx) reads a score against its governed bands. All five are listed under Platform tools.
- **[CardHeader](demo/docs/pages/card.mdx)**: `spacing` sets the space under the header to `"default"` (16px), `"compact"` (12px) or `"none"`.
- **[MetricCards from data](demo/docs/pages/metric-card.mdx)**: `items` draws every card, `loading` holds the row at `placeholderCount` skeleton cards, and an item that could not be read shows `unavailableLabel` instead of zero.
- **[MetricCard links](demo/docs/pages/metric-card.mdx)**: `href` opens a route through the router adapter's `Link`. The card keeps its full height in `MetricCards` and shows a focus ring.
- **[Custom routers](demo/docs/pages/router-adapter.mdx)**: `@rfdtech/components/router-adapter` provides the router provider and types without importing React Router or Next. React Router is now an optional peer; existing framework entry points remain available.
- **[Isolated styles](demo/docs/pages/theme.mdx)**: `components-only.css` supplies namespaced defaults and component styles in Tailwind's components layer, without fonts, generic theme tokens or page resets. Existing stylesheets retain their behaviour.
- **Package**: published privately to GitHub Packages as `@clet-gsl-dev/components`; install it under the alias `@rfdtech/components` so imports do not change ([Getting started](demo/docs/pages/getting-started.mdx)).
- **Licences**: the package is proprietary (`UNLICENSED`) and includes OFL notices for Lato and Roboto Serif. Third-party notices identify Matimo and bundled CLET assets whose redistribution terms still need owner confirmation.
- **Combobox `onSearchChange`**: a server-searched picker. The typed term is handed to the app and the options it passes back are shown unfiltered, so a person or record picker can search the whole register on the server instead of filtering the rows it loaded.
- **Modal**: `backdrop="blur"` on `Modal` and `ModalContent` makes a lock for a session interrupt such as idle sign-out. The overlay blurs the page by `--clet-overlay-blur` (16px), and the overlay and content sit at `--clet-z-lock` (1600) and `--clet-z-lock-content` (1601), above toasts and menus. Where `backdrop-filter` is unsupported, under `prefers-reduced-transparency` or in forced colours, an opaque background hides the page instead. A lock is not dismissed by Escape or an outside click unless the caller passes its own `onEscapeKeyDown`, `onPointerDownOutside` or `onInteractOutside` on `ModalContent`, and that handler decides; focus leaving a modal never closes it. Selects, popovers, dropdowns, overlays, modals and alerts opened from a lock's content are raised above it (1650 to 1703), a `--gsl-z-*` override still beats that, and `<html>` carries `data-clet-lock` while a lock is open.
- **AppHeaderNotifications**: `onOpenChange` reports when the panel opens or closes, and `emptyLabel` sets the empty sentence for the active filter.
- **BulkImportModal**: a file field with `multiple` keeps several files per row, listed in `result.fileLists` with the first still on `result.files`. `keepOpenOnComplete` leaves the modal open after Confirm, and `validateResult` can block Confirm with a message shown beside it. **UploadField** refuses a file whose type is not in `accept` when it is dropped as well as when it is picked.
- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: transcript lines name the speaker when it changes. `renderTranscriptHeader` adds application controls, such as a version picker, to the transcript header. `transcriptText` shows words with no timings and `transcriptMessage` replaces the status message. Back 10 seconds and Forward 10 seconds sit beside Play, the seek bar moves 5 seconds with the arrow keys and 30 with Page Up and Page Down, and the player comes before the transcript in keyboard order. TIFF files are detected as unsupported, and `.mpga` as audio. A `.mpeg` file needs its MIME type, because the extension is shared by MPEG video and audio.

### Changed

- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: on phones the sign-in sheet stops below the CLET mark, so the mark stays in view.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: the split panel returns to the design navy and the gold button to a white label, both set on this screen only. Phones show the description, label the swipe hint "Swipe up to sign in" and snap fully to the artwork or the sign-in panel. Higher contrast mode switches the button label to navy.
- **[Popup](demo/docs/pages/popup.mdx)** and **[Modal](demo/docs/pages/modal.mdx)**: the standard width is 500px, down from 640px.
- **[Accessibility panel](demo/docs/pages/app-header.mdx)**: the More options caret sits as far from the right edge as its label does from the left.
- **[AppHeader notifications](demo/docs/pages/app-header.mdx)**: only unread items sit on a card; read items are plain. Hover or keyboard focus underlines the title. In forced colours, unread items keep an outline and their dot.
- **[Soft table](demo/docs/pages/table.mdx)**: filter dropdowns and other controls match the search box: its faint border, soft shadow, hover and focus ring, and one height that scales with text size.
- **[ProcessingWidget](demo/docs/pages/processing-widget.mdx)**: circular progress replaces the row timer and horizontal bars. Unknown progress remains indeterminate; confirmed success fills the ring and shows a check.
- **[QuickActionCard](demo/docs/pages/quick-actions.mdx)**: a tile with `href` renders the router adapter's `Link`, so it opens in-app instead of reloading the page.
- **[Stepper](demo/docs/pages/stepper.mdx)**: a completed `workflow` step no longer prints "Done" by default, because the filled marker already says it. `doneLabel` still sets a word for all steps or one.
- **[Modal](demo/docs/pages/modal.mdx)**: restored as a supported component with Popup's default/max frames and semantic actions. Both implementations remain separate. Callers render the opener and control `open` and `onOpenChange`. Library flows and demo callers now use Modal.
- **[Infinite scroll](demo/docs/pages/infinite-scroll.mdx)**: InfiniteCursor and useInfiniteScroll preload 400px before the cursor enters view, up from 200px. Combobox loads its next page 200px before the end, up from 80px. Loading guards and caller-supplied margins still apply.
- **[TableDetailCell](demo/docs/pages/table-detail-cell.mdx)**: renamed RecordCell to reflect its use for people, organisations, documents and other table items. Props and layout stay compatible; RecordCell and its type names remain deprecated aliases.
- **[Theme checks](demo/docs/pages/theme.mdx)**: the browser gate preserves the published status palette and primary colour family, checking badge, banner and action variants alongside contrast.
- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)**: PDF.js renders width-fitted pages with selectable text and dark-mode page colours. Rendering loads on demand and cancels when the source changes. RecordPreview keeps the surrounding canvas transparent and hides the viewer toolbar.
- **[ItemCard and ItemGrid](demo/docs/pages/item-browser.mdx)**: checkboxes appear after the first item is selected from its corner or right-click menu. Clearing the last selection hides them.
- **[What's new](demo/pages/WhatsNewPage.tsx)**: keeps all 2.5.x changes against the 2.4.7 baseline. Patch bumps retain the collection; a new minor or major release resets it. The page includes a working PDF preview.
- **[Accessibility panel](demo/docs/pages/app-header.mdx)**: Reset only appears once a setting differs from its default, and hides again after it is used. Keyboard focus stays in the panel when it goes.

### Fixed

- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: keep the PDF renderer measurable behind its loading state so archived evidence opens without an indefinite loader.
- **Next.js entry**: `@rfdtech/components/next` now exports `MetricCards`.
- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: Download stays beside Close for single and multiple attachments. Navigation arrows remain visible beside it.
- **[Dropdown](demo/docs/pages/dropdown.mdx)**: Field labels, descriptions, errors and IDs reach the trigger. Forwarded refs and focus handlers target that control. Open menus make background controls inert and restore them on close.
- **[Field](demo/docs/pages/form-field.mdx)**: validation errors use the theme's readable error-text token.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: active links announce the current page unless callers supply another `aria-current` value. Plain selected links use the readable gold text token.
- **[Input focus](demo/docs/pages/form-field.mdx)**: invalid controls use the error token for their focus ring. Browser checks force profile images to fail before measuring initials contrast.
- **[Accessibility panel](demo/docs/pages/app-header.mdx)**: removes stacked bottom padding when More options is collapsed or expanded.
- **[TableDetailCell](demo/docs/pages/table-detail-cell.mdx)**: aligns the image or icon with compact detail text. The example uses a person's avatar, email address and department.
- **[Signature](demo/docs/pages/signature.mdx)**: drawn and stored JSON signatures use the theme's text colour with a thicker 3.5px stroke. Open pads redraw existing ink when the theme changes; explicit colour and width overrides remain available.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: profile initials use the primary foreground token, maintaining contrast on dark mode's lighter primary fill.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: initials use system text and background colours when forced colours are active.
- **useTableState** and **useTableFilter**: two writes made through the same instance of either hook, such as two quick filter picks, now both land before the router commits the first; the second used to drop the first. Not covered: writes from two separate hook instances in one tick, the direct writers in TableHeader (debounced search, filter Apply, reset), TablePagination, useTablePagination and useTabsState, and a Back that lands on an equal search string while a write is still pending, which can bring that write back on the next write.

- **UploadField**: a pick that mixes accepted and refused types keeps the accepted files and names the refused ones in the type message, rather than dropping them without a word. A MIME entry in `accept`, such as `application/pdf`, also matches a file by its known extensions, so a file the browser reports with no type is no longer refused.

### Breaking

- **BulkImportModal validators**: `validateMappedRows` and `validateBatch` now take `files` as `Record<number, Record<string, File[]>>`, a list of files per field, in place of one `File` per field. Wrap a single file as `[file]`.
- **[Modal API](demo/docs/pages/modal.mdx)**: `trigger`, `ModalTrigger`, `ModalOverlay`, the old size names, `preferOlderVersion`, `returnFocusTo` and `preventClose` props are removed. Render the opener outside Modal and use `open` and `onOpenChange`. `ModalContent` owns its portal and overlay. Use `size="default"` or `size="max"`, controlled `onOpenChange` for close guards, and `onCloseAutoFocus` for a custom focus target.

## [2.5.0] - 2026-10-10

Changes since [v2.4.7](https://www.npmjs.com/package/@rfdtech/components/v/2.4.7), the last release before 2.5. Try the new and changed components on the What's new page in Dashboard 4.

The 2.5 collection starts from [`1a7e6c4`](https://github.com/CLET-GSL-DEV/gsl-components/commit/1a7e6c42d2d6247c5e8268b8a47fc5bdbd418edc), the release baseline before the 2.5 changes.

### Added

- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: preview record attachments in a Popup, including documents, images, spreadsheets, audio and video. Audio uses a stereo SVG visualizer and a timestamped, seekable transcript. Download one attachment or an accessible-attachment ZIP. Restricted files have a built-in access-request form; processing records have a static empty state. File-type SVGs indicate loading and respect reduced motion.
- **[ProcessingWidget](demo/docs/pages/processing-widget.mdx)**: track application-supplied progress for several records in a collapsible floating Card. Open completed records, inspect failures and retry when permitted. Successful items dismiss automatically.
- **[RecordCell](demo/docs/pages/record-cell.mdx)**: combine a name, business reference and required fallback icon in a table identity cell, with an optional image.
- **[ItemBrowser](demo/docs/pages/item-browser.mdx)**: browse record tiles or a table with ItemCard, ItemGrid, ViewToggle, FacetFilter and FileTypeIcon. useViewState and useFacetState preserve selections in the URL. FacetFilter supports optional cursor pagination.
- **[useAccessibilityPreferences](demo/docs/pages/app-header.mdx)**: save text spacing, density, contrast, bold text, link underlines, focus and reduced-motion choices on the device. Shared styles respond to these choices in both themes.
- **[Popup sizing](demo/docs/pages/popup.mdx)**: `size="max"` provides a fixed viewport-bounded workspace. RecordPreview and BulkImportModal expose it and use it by default. Modal also supports `size="full"`.
- **[Platform tools and standards](demo/docs/pages/design-standards.mdx)**: docs separate platform tools from components. The design-standards guide covers shared UI rules; `rfdui setup` ships six anti-slop skills, API-authoring guidance and a Vite tree-shaking guide. `rfdui check` prints the standards before checking.
- **What's new**: Dashboard 4 has interactive previews and docs links for this release. The page compares v2.5.0 with npm's published v2.4.7; release notes link to the affected component docs.
- **[Browser accessibility](demo/docs/pages/design-standards.mdx)**: the pre-push hook and CI run Playwright and axe-core across both themes, five viewport sizes, higher contrast, combined accessibility preferences and forced colours. Header icons also receive a non-text contrast check.

### Changed

- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: compact attachment navigation shares the header with download and close controls. Long names truncate while retaining the extension. Download uses an animated icon, Tooltip and menu. Rounded preview surfaces reuse DocumentViewer for supported files; audio and transcripts use a separate compact player. Transcript rows show a timestamp and small sentence text, with underline-only hover and current-line highlighting.
- **[ProcessingWidget](demo/docs/pages/processing-widget.mdx)**: rows show the record name and reference without stage or percentage subtext. Only failures show an error message. Error details and retries use inline icons.
- **[Modal](demo/docs/pages/modal.mdx)**: uses the shared Popup frame by default. `preferOlderVersion` preserves the previous frame where needed.
- **[AppHeaderAccessibility](demo/docs/pages/app-header.mdx)**: Reset comes before the Light, Dark and System icon tabs. Density retains segmented tabs; More options matches its track and expands smoothly to reveal the extra switches. Reduced motion removes the transition. Reset tooltips use system colours in forced-colour mode. On phones its trigger floats, can be dragged and can tuck into a screen edge.
- **[ButtonList](demo/docs/pages/button-list.mdx)**, **[Popup](demo/docs/pages/popup.mdx)** and **[ConfirmPopup](demo/docs/pages/confirm-popup.mdx)**: action variants set semantic order, and footer actions share the row equally. Shared close-button tokens align Popup, Sheet, Modal, Dialog, Banner, notification search and sidebar controls.
- **[BulkImportModal](demo/docs/pages/bulk-import-modal.mdx)**: uses PopupHeader and Stepper directly. Match expected fields to uploaded columns, then validate values and supporting files. Unmapped columns are excluded from the import.
- **[Combobox](demo/docs/pages/combobox.mdx)**: options can show counts, and `selectedLabel` formats trigger text for single or multiple selection.
- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)**: `onDocumentLoad` and `onDocumentError` report PDF and image embed loading. RecordPreview uses them for its loading and failure states.
- **[Banner](demo/docs/pages/banner.mdx)**: updated border and accent colours for success, danger, warning and information variants.
- **[Command](demo/docs/pages/command.mdx)**: inline search uses the shared Input appearance.
- **[Tree shaking](demo/docs/pages/tree-shaking.mdx)**: all library targets externalize package dependencies consistently. Button-only checks reject retained record-preview and record-cell code.
- **[ItemCard and ItemGrid](demo/docs/pages/item-browser.mdx)**: controlled checkbox selection, select-all and shared corner/right-click actions. Applications provide permitted actions; selected records stay selected when the example switches to a table.
- **[Tabs](demo/docs/pages/tabs.mdx)**: prefer flat-primary for new interfaces. The table example uses this variant.
- **[Theme colours](demo/docs/pages/theme.mdx)**, **[Badge](demo/docs/pages/badge.mdx)** and **[Banner](demo/docs/pages/banner.mdx)**: dark primary controls pair a lighter blue with dark text. Status variants use theme colours; higher contrast preserves dark and light surfaces, including portaled controls.

### Fixed

- **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: all six variants use container-based responsive layouts and theme colours. Short screens scroll without hiding actions; long copy and text scaling reflow. Mobile navigation supports Escape, focus return and outside clicks. Footer help links say "Contact helpdesk".
- **[RecordPreview](demo/docs/pages/record-preview.mdx)**: spreadsheet grid lines remain visible in dark mode. SVG images fit flush within their frame. Nested Tooltip and download menus have independent Popover scopes.
- **[BulkImportModal](demo/docs/pages/bulk-import-modal.mdx)**: supplied titles render in the shared header. Manually mapped validation values populate correctly, and error tooltips remain above neighbouring rows and below the sticky header.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: collapsed groups expose their items, expanded groups restore saved choices, and active links retain their selected colour on hover.
- **[AppHeaderSearch](demo/docs/pages/app-header.mdx)**: selecting a result clears search. Notification search uses one control to clear text or close the empty search.
- **[Command](demo/docs/pages/command.mdx)**: typing reopens inline results after selection, Escape or outside dismissal. Clear controls follow controlled values.
- **[Table](demo/docs/pages/table.mdx)**: reset preserves unrelated URL parameters and other collections. Paginated facets preserve explicit selections when all loaded options are selected and more pages exist.
- **[Demo links](demo/docs/pages/error-screen.mdx)**: preserve component button colours so primary action labels remain readable in error-screen previews.
- **[Header icons](demo/docs/pages/app-header.mdx)**: use the page foreground in dark mode. Primary header surfaces have a separate foreground token. Forced-colour buttons and active tabs use system colours.
- **[Combobox](demo/docs/pages/combobox.mdx)**: closed triggers no longer reference an absent results panel. The inline Command example keeps its results list mounted so its ARIA reference resolves.

### Deprecated

- **[Dialog](demo/docs/pages/dialog.mdx)** and its parts: use Popup. Full forms belong on their own pages.

### Removed

- **[Notice](demo/docs/pages/banner.mdx)**: use Banner. `npx rfdui migrate` rewrites Notice references.

### Breaking

- **[Badge](demo/docs/pages/badge.mdx)**: `variant` is required and accepts only `neutral`, `navy`, `success`, `fail`, `info` or `amber`. Custom `style` and `color` are removed; `size` is ignored. Migrate `default` and `outline` to `neutral`, `primary` to `navy`, `warning` to `amber`, and `error` to `fail`.
- **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: one shared layout supports `not-found`, `server-error`, `forbidden`, `maintenance`, `offline` and `session-expired`. It has configurable actions, identity, navigation and footer links. `code`, `backgroundImage` and `signOutLabel` are ignored; existing action callback aliases remain supported.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: the split layout is the only layout. The glass variant, custom logo and brand props are removed; `variant` is ignored.


## [2.4.7] - 2026-10-08

Signatures, official documents and approvals: capture a signature in a popup, keep it as JSON in a record's metadata, and render it on a printable record with every signer and approver on the last page. Also `npx rfdui check`, which runs the org standard against any repo, and quieter overlays.

### Added

- **[Signature](demo/docs/pages/signature.mdx)** (new): [`SignaturePopup`](demo/docs/pages/signature.mdx) captures a drawn signature (or offers the signer's saved one first) and returns it as JSON, SVG and PNG; [`SignaturePad`](demo/docs/pages/signature.mdx) is the drawing surface on its own; [`Signature`](demo/docs/pages/signature.mdx) draws a stored signature from its JSON or an image URL; [`SignatureBlock`](demo/docs/pages/signature.mdx) and [`SignatureGrid`](demo/docs/pages/signature.mdx) show signing lines with the signer's name, role and date, and slots still waiting. Signatures live in record metadata under `signatures`: `signaturesFromMetadata`, `signatureMetadataSchema` and `appendSignature` read and append them without losing other keys.
- **[OfficialDocument](demo/docs/pages/official-document.mdx)** (new): a printable official record with a letterhead, body, signing lines, archive footer and a toolbar that never prints. `approvals` takes [`ApprovalChain`](demo/docs/pages/approval-chain.mdx)'s steps and shows them as a grid on the last page: each approver's signature, their initials when they approved without signing, and the approvals still waiting. `approvalsToSignatures` does the same for any [`SignatureGrid`](demo/docs/pages/signature.mdx), and a `SignatureSlot` with `initialled` shows initials as its mark.
- **[ApprovalChain](demo/docs/pages/approval-chain.mdx)** (new): the approvers a request passes through, in order, with each one's decision, note and, for sign-offs, signature.
- **rfdui check**: `npx rfdui check [dir...]` runs the bundled anti-slop Oxlint rules and each repo's `tools/repo-rules` harness against any repo, and exits 1 when one does not follow the standard. `--antislop-only` and `--rules-only` run one half.

### Changed

- [`Popup`](demo/docs/pages/popup.mdx), [`ConfirmPopup`](demo/docs/pages/confirm-popup.mdx) and [`Sheet`](demo/docs/pages/sheet.mdx) overlays no longer blur the page: they dim it with the `--clet-overlay` token, the same as [`Dialog`](demo/docs/pages/dialog.mdx).
- The dim behind the header popovers (profile, notifications, text size, apps) now covers the header too. Only the search results keep the header lit, so the field you are typing in stays readable.
- The profile menu grows to fit the user's name (320px minimum) and the header profile trigger no longer caps at 240px. The name is never truncated; the email and role truncate instead.

### Fixed

- [`RoleSelect`](demo/docs/pages/role-select.mdx)'s confirm dialog opened behind the profile menu's dim when the switcher sat inside that menu. It now takes the alert layer, above popovers.
- The repo-rules harness loads on Node 24 again: it no longer imports `isString` from `node:util`, which Node 24 removed.

## [2.4.6] - 2026-10-08

A patch release: [`Popup`](demo/docs/pages/popup.mdx) is now the one dialog, always centred and driven by props (with [`Modal`](demo/docs/pages/modal.mdx) deprecated in its favour), [`Banner`](demo/docs/pages/banner.mdx) is text only, and [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx) stops at each country's length limit, hides the trunk `0`, and lets the country be changed in every setup.

### Added

- Oxlint with vendored anti-slop rules as errors, pinned compatible plugin dependencies, and enforcement through the lint command.
- **[Popup](demo/docs/pages/popup.mdx)**: a props-driven dialog. `<Popup title description actions trigger open onOpenChange>{body}</Popup>`: setting `title` selects it. It always opens centred over the page on a dimmed, blurred backdrop, with a circled X, never anchored to the element that opened it. `actions` are semantic buttons that fill the footer row equally (one fills it, three take a third each). Returns focus to whatever opened it, including a button that opened it from state.

### Changed

- Resolve Oxlint and ESLint findings, strengthen component and MCP contracts, and use real DOM and canvas objects in tests.
- **Avatar**: new `xs` size, and the sizes are now xs 24, sm 32, md 40, lg 56 (were sm 28, md 36, lg 48). Initials are weight 600 at 9, 11, 13 and 17px. The fill is a flat `--clet-avatar-bg` (`#1f3d6b`) instead of a per-name gradient; `background` and `backgroundVar` still override it.
- **[Table](demo/docs/pages/table.mdx)**: search always sits at the start of the header bar and filters and actions at the end, whatever order they were written in. The `soft` variant no longer reverses the bar.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: in the dark theme the plain header's icons are white instead of the primary blue.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: the built-in menu, collapse, drawer-close and group chevron icons are Phosphor, not lucide.
- **[HeroBanner](demo/docs/pages/hero-banner.mdx)**: the date no longer carries a calendar icon.
- **[CalendarDisplay](demo/docs/pages/calendar-display.mdx)** (new): the calendar unit on its own, with a header of arrows and month and year dropdowns, weekday labels and the day grid, under its own `--clet-calendar-*` colour tokens. [`DateSelector`](demo/docs/pages/date-selector.mdx) and [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) render it inside their popovers and decide what a press means.
- **[ButtonList](demo/docs/pages/button-list.mdx)** (new): a divided row of data-driven actions where the last button is always primary and the rest secondary. `SheetFooter` takes `actions` to build one, and the date pickers use it for Cancel and Apply.
- **[DateSelector](demo/docs/pages/date-selector.mdx)**: redesigned on [`CalendarDisplay`](demo/docs/pages/calendar-display.mdx) with a Cancel and Apply footer. Pressing a day now only marks it until Apply; `confirm={false}` restores commit-on-press. The month and year grids are replaced by dropdowns in the header (`minYear`, `maxYear`, `locale`, `cancelLabel`, `applyLabel` added; the `calendarMonth*` and `calendarYear*` class names are deprecated no-ops).
- **[DateRangeSelector](demo/docs/pages/date-range-selector.mdx)**: redesigned on two [`CalendarDisplay`](demo/docs/pages/calendar-display.mdx) units, the left with only a previous arrow and the right with only a next arrow (each month still moves on its own, and from its dropdowns), a presets rail, and a footer with the chosen range and Cancel and Apply. The range text shows whenever a start is chosen, not only with presets.
- **Textarea**: `showCount` adds a counter in the bottom corner (`12/200` with `maxLength`). `FieldLabel` takes `required` for a star after the label.
- **[QuickActions](demo/docs/pages/quick-actions.mdx)**: tiles are now an icon over a label on a soft grey card, and `QuickActionCard` is exported for a single tile (a link when `href` is set). Items accept `href` and `disabled`.
- **Notifications** (AppHeader): the popover is a 360px card with a segmented pill filter, a link-style "Mark all as read", grey group labels and 20px-radius cards, with the unread dot and times as designed.
- **[Stepper](demo/docs/pages/stepper.mdx)**: states are green (done: pale fill and green ring, current: solid dark green, upcoming: grey outline) with a solid green line behind finished steps and a dashed one ahead, for both the number and icon variants. New `size` (`sm`, `md`, `lg`) and `connectors` props, and `description` now shows under the label in the default variant too.
- **Controls**: `Textarea`, [`Dropdown`](demo/docs/pages/dropdown.mdx), [`Combobox`](demo/docs/pages/combobox.mdx), [`DateSelector`](demo/docs/pages/date-selector.mdx), [`TimeSelector`](demo/docs/pages/time-selector.mdx), [`CountrySelector`](demo/docs/pages/country-selector.mdx) and [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx) share the new `Input` box: 10px radius, `#fafafa` fill, soft shadow, hover shade, two-step focus ring, red error border and a borderless faint disabled state, all from the new `--clet-input-*` tokens.
- **Dark theme**: the dark palette is now the navy-anchored one from iam-3.0 (page `#0a1a26`, panels `#10242f`, text `#f3f6f8`, lines `#2b4553`, primary `#2a74a9`, lifted success, danger and warning), with the lifted gold from the gov portal. Status text and the primary fill still clear WCAG AA.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: hovering or focusing the profile trigger no longer paints a background over it. The name is underlined and the avatar disc shifts a shade darker.
- **Input**: restyled from the Text Input frame: 40px, 10px radius, `#fafafa` fill with a soft one-pixel shadow, 14px text, a hover shade, a pale focus border inside a white ring and a coloured outer ring, a red error border, and a borderless faint-grey disabled state, with a dark-theme set. New `leadingIcon` and `trailingIcon` props wrap the input in a box with 20px icons; without them the markup is unchanged.
- **Field**: label is 14px/500 with a new `optional` prop on `FieldLabel` (`true` shows "(Optional)"); hint and error text are 12px with a 16px mark beside them, the error in red; the gap is 4px.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: on phones (900px and under) the `split` variant fills the screen with the artwork and the sign-in panel waits below it; swiping up slides the panel over the artwork like a sheet and the scroll settles on one or the other. A swipe hint at the foot of the artwork (a finger drawing up with a trail of carets, still under reduced motion) also scrolls to the panel on tap. New `scrollLabel` prop for its accessible name and `classNames.swipe`. The landscape-phone special case is gone.
- **[Sheet](demo/docs/pages/sheet.mdx)**: left and right sheets are now floating drawers, 500px wide, inset 24px from the viewport with a 24px radius and a soft 4px ring instead of a border. Padding is 24px with 16px between header, body and footer; the header loses its tinted band, the title is 20px and the description 12px, the close button is a 24px Phosphor circled X, and the footer is a divider above right-aligned actions 12px apart. The overlay is a 10% black scrim with an 8px blur in the light theme. Top and bottom sheets stay flush and round only their inner edge.
- **[PhoneNumberInput](demo/docs/pages/phone-number-input.mdx)**: entry stops at the longest number the selected country allows (from `libphonenumber-js`): extra digits are refused and a paste is cut to fit. Changing the country applies the new country's limit. The leading trunk `0` (and `8` in Russia) is accepted but never shown and never in the value, so typing `0241234567` shows `24 123 4567` and emits `+233241234567`; a leading digit that is part of the number (Italy's `06`) stays. Numbers are grouped without the trunk prefix, so a US number reads `416 555 0123` (was `(416) 555-0123`) and a UK number `7400 123456` (was `07400 123456`).
- **[Popup](demo/docs/pages/popup.mdx)**, **[ConfirmPopup](demo/docs/pages/confirm-popup.mdx)**: one size. The card is 640px (never wider than the viewport) with 32px padding and 24px between sections, the description is 16px, the close button is a circled X, and the footer buttons are large and always one row of equal widths.
- **[Popup](demo/docs/pages/popup.mdx)**: the compound parts (`PopupContent`, `PopupHeader`, `PopupTitle`, `PopupDescription`, `PopupBody`, `PopupFooter`, `PopupTrigger`, `PopupClose`, `PopupPortal`) are now built on Radix Dialog instead of Popover, so they open centred with a backdrop too. A grc-style sign-out prompt that faked an anchor now centres without changes.
- **[Banner](demo/docs/pages/banner.mdx)**: text only. `heading` and `subtext` are plain strings, the `action` slot and its `classNames.actions` and `classNames.action` are removed, and `children` are no longer accepted. The ✕ dismiss stays, and still shows only when `onClose` is passed.

### Fixed

- **[PhoneNumberInput](demo/docs/pages/phone-number-input.mdx)**: in controlled mode (a `value` of any kind, including `""` from a form) the country can be changed. Picking a country while the field was empty snapped back to the default, because the country was read from the E.164 value alone, and a shared dial code such as `+1` always resolved to the first country that uses it. The picked country is now kept, and a `value` that carries a different dial code still wins. Tested uncontrolled, with `useState`, and with react-hook-form `Controller` and `useController`.

### Deprecated

- **[Modal](demo/docs/pages/modal.mdx)** and its parts (`ModalContent`, `ModalHeader`, ...): use [`Popup`](demo/docs/pages/popup.mdx). If the content needs more room than a popup gives, send the user to a full-screen page rather than a bigger modal.
- **[Popup](demo/docs/pages/popup.mdx)** compound parts (`PopupContent`, `PopupHeader`, `PopupTitle`, `PopupDescription`, `PopupBody`, `PopupFooter`, `PopupTrigger`, `PopupAnchor`, `PopupPortal`) and the `modal` prop: use the props on [`Popup`](demo/docs/pages/popup.mdx). `PopupAnchor`, the popover placement props (`side`, `align`, `sideOffset`, `alignOffset`, `collisionPadding`, `avoidCollisions`, `sticky`, `hideWhenDetached`, `arrowPadding`, `collisionBoundary`) and `PopupFooter layout` are ignored.

### Breaking

- **[Popup](demo/docs/pages/popup.mdx)**, **[ConfirmPopup](demo/docs/pages/confirm-popup.mdx)**: `size`, the `xs` to `xl` classes, and the `PopupSize` and `PopupFooterLayout` types are removed; every popup is 640px, set by `--clet-popup-width`. Passing `size` no longer typechecks; delete it. [`Popup`](demo/docs/pages/popup.mdx) is no longer a Radix Popover: it does not anchor, and `PopupContent` renders in a portal with a backdrop.
- **[Banner](demo/docs/pages/banner.mdx)**: `action`, `classNames.actions`, `classNames.action` and `children` are removed, and `heading` and `subtext` no longer accept elements. Passing them no longer typechecks; move the button or link onto the page.

## [2.4.5] - 2026-10-05

A patch release for the [`LoginScreen`](demo/docs/pages/login-screen.mdx) split sign-in: it now fits a phone screen without scrolling, animates every element in, and takes its colours from the theme.

### Added

- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: the `split` variant now animates in: the photo settles from a slight zoom, the navy panel slides in from the right (rises from below when stacked), the Adinkra pattern fades up behind the copy, and the description rises between the heading and the button. All of it is off under `prefers-reduced-motion`.
- **LoginScreen docs**: the example shows the `glass` and `split` variants side by side.

### Changed

- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: the stacked `split` layout (900px and narrower) fits the viewport exactly, so the page never scrolls. The artwork takes the height the panel leaves, the headline and panel spacing are tighter, the panel heading, button, footnote, help line and policy links are smaller, and phones (600px and narrower) hide the headline description. A landscape phone, too short to fit, scrolls instead of clipping.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: the screen defines no colour tokens of its own. The panel and artwork surface follow `--clet-primary-surface`, the text `--clet-on-primary` and the button `--clet-secondary`, each with its `--gsl-*` override. The glass fill is `--clet-primary-surface` at 40% (was 40% black), so the frosted panel has a faint navy tint.

### Breaking

- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: `--clet-login-screen-surface`, `--clet-login-screen-text`, `--clet-login-screen-accent`, `--clet-login-screen-side` and `--clet-login-screen-side-text` (and their `--gsl-login-screen-*` overrides) are removed. Override `--clet-primary-surface`, `--clet-on-primary` and `--clet-secondary` instead. In dark mode the split panel is now `#0a2233` (was `#051b2c`).

## [2.4.4] - 2026-10-05

A patch release collecting the component, design and bundle work of the stacked PRs. Several defaults changed (the lightest shadow, the default [`Card`](demo/docs/pages/card.mdx), the [`Tabs`](demo/docs/pages/tabs.mdx) default variant, `MetricCards`); pass `variant="default"` to [`Tabs`](demo/docs/pages/tabs.mdx), `bordered` to [`Card`](demo/docs/pages/card.mdx) or `variant="transparent"` to `MetricCards` to keep the previous look.

### Added

- **[PageBanner](demo/docs/pages/page-banner.mdx)**: a quiet page-level context card (icon chip, title, description, optional action), with no status colour and no dismiss. [`Banner`](demo/docs/pages/banner.mdx) stays the status notice.
- **[ListItem](demo/docs/pages/list-item.mdx)**: a list row with a slot for everything: an optional icon chip, a title with `meta` inline beside it (a badge, a counter), a description, free `children` under that, and a trailing slot (text or any component) pinned to the top, middle or bottom with `trailingAlign`. `onClick` makes the whole row clickable with a hover fill and a keyboard-focusable hit button, with controls in `trailing` still working on top. It never expands; [`ExpandableItem`](demo/docs/pages/expandable-item.mdx) is unchanged.
- **[Stepper](demo/docs/pages/stepper.mdx)**: `variant="workflow"`, for showing where a record is in a process (an appeal, an application, an approval chain). Icon markers sit on a dashed line with a title and a brief subtext under each (`icon` and `description` on `Step`). Steps before `value` are complete: the marker and the line out of it fill in the secondary colour, animated, and the subtext becomes "Done" (`doneLabel`). The current step is ringed in the secondary colour. `clickable` and `disabled` decide which steps can be opened, with no hover fill. Stacks vertically on phones.
- **Infinite scroll guide** (`/docs/infinite-scroll`): how `useInfiniteScroll` and [`DotsLoader`](demo/docs/pages/dots-loader.mdx) fit together, step by step, with a live example and a TanStack Query wiring.
- **[DotsLoader](demo/docs/pages/dots-loader.mdx)**: three dots that swell one after another in a continuous wave, in three sizes, any colour and a screen-reader label. The loading mark under a list that fetches its next page.
- **[CalendarView](demo/docs/pages/calendar-view.mdx)**: a month grid for showing events. Always six weeks so the height never jumps, tinted event chips, a "+N more" list past `maxEventsPerDay`, day selection and keyboard navigation; chips collapse to dots in containers narrower than 640px.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)** and **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: full-viewport sign-in and 404/403/500 pages on a shared frame, the first with artwork, a headline and a frosted glass panel, the second with an animated dark aurora.
- **useInfiniteScroll**: put `sentinelRef` after the last item; when it scrolls into view and there is more, `onLoadMore` fires so you fetch and add the next page. It never fetches or stores data itself.
- **[Card](demo/docs/pages/card.mdx)**: `variant="default" | "panel" | "bordered"`. `panel` is a tinted background on the same shadow; `bordered` (also the existing `bordered` prop) is the previous look.
- **[Tabs](demo/docs/pages/tabs.mdx)**: `variant="flat-primary"`, the flat bar with a primary-coloured active pill and an on-primary label.
- **[ConfirmPopup](demo/docs/pages/confirm-popup.mdx)**: a confirmation centred over the page on a dimmed, blurred backdrop, driven entirely by props (`title`, `description`, `trigger`, `confirmLabel`, `onConfirm`, `destructive`, an optional body for an input, `confirmDisabled`). `onConfirm` may return a promise. A new component beside [`Popup`](demo/docs/pages/popup.mdx), which is unchanged.
- **[Popup](demo/docs/pages/popup.mdx)**: `PopupFooter` takes semantic `actions` (`{ label, variant, onClick, disabled, loading, closes }`) and renders, styles and wires the buttons; `PopupContent` takes a `size` (`xs` 350px to `xl` 680px, default `md` 480px).
- **[ExpandableItem](demo/docs/pages/expandable-item.mdx)**: `togglePosition="right"` moves the open/close chevron to the far right, after the trailing slot.
- **MetricCards**: `variant="transparent"` (the previous look) and a `columns` ceiling (default 4).
- **[AppHeaderSearch](demo/docs/pages/app-header.mdx)**: `fullscreen` opens search over the whole screen with the field pinned at the top, and `suggestions` list under it while nothing is typed. [`Command`](demo/docs/pages/command.mdx) takes `presentation="static"`, `backdrop` and a `leading` slot on `CommandInput`.
- **AppHeaderNotifications**: an unread badge on the bell. `count` sets the number (default: the unread `AppHeaderNotificationItem`s) and `showBadge={false}` hides it.
- **[Banner](demo/docs/pages/banner.mdx)**: `appearance` (`"outlined"`, the default, or `"filled"`), and a long `subtext` is held to two lines with an inline "Read more" toggle (`expandLabel`, `collapseLabel`, `classNames.more`).
- **[BulkImportModal](demo/docs/pages/bulk-import-modal.mdx)**: a field of type `"file"` (with `accept` and `maxFileSizeBytes`) attaches one file per row in the Validate step, and the attached files come back on `result.files` (`Record<rowIndex, Record<fieldKey, File>>`). `useBulkImportFlow` exposes `rowFiles` and `setRowFile`. `BulkImportFieldType` gains `"file"`.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: `SidebarLink` takes an optional `description`, a short line on what the destination does for the signed-in user, shown in a tooltip on hover and focus and wired with `aria-describedby`.
- **Entries**: per-component ESM entries, `import { Button } from "@rfdtech/components/button"`, plus `@rfdtech/components/react-router` to register the router adapter once when using them. Never mix them with the root entry.
- **Styles**: `@rfdtech/components/components.css` (every component style, no fonts) and `@rfdtech/components/fonts.css` (the 18 font faces). `style.css` is unchanged and still holds both.
- **[DateRangeSelector](demo/docs/pages/date-range-selector.mdx)**: `locale` prop for the trigger label and the day names (default `"en-US"`).
- **AppHeaderNotifications**: `title`, `width` and `align` props for the panel.
- **Tooling**: `scripts/codemods/annotate-pure.mjs` (`--check` fails on a missing or repeated `@__PURE__`) and `pnpm check:treeshake`, which builds an app importing only [`Button`](demo/docs/pages/button.mdx) from each entry and fails on base64, heavy static imports, a byte budget or the class names of any newer component.

- **AppHeaderNotifications**: `onSearch` adds a search button that swaps the title row for a focused search field; the query arrives debounced (300ms, fixed), and as `""` when the search closes. Escape closes the search, not the panel. `filters`, `filter` and `onFilterChange` take your own filter tabs (for example All, Requests, Unread) for server-side filtering; `onMarkAllRead` and `markAllReadLabel` add the mark-all action.
- **AppHeaderNotificationGroup**: a labelled run of notifications ("Today", "Earlier"); the built-in Unread filter looks inside groups.
- **AppHeaderNotificationItem**: `title`, the bold heading of the card; `text` becomes the two-line message under it. Without a `title`, `text` is the heading as before.
- **[PhoneNumberInput](demo/docs/pages/phone-number-input.mdx)**: `onChange` receives a second argument with the parts behind the E.164 value: `countryCode` (`"GH"`), `dialCode` (`"+233"`), `nationalNumber` and `e164`. Passing `field.onChange` from react-hook-form still stores the E.164 string. `PhoneNumberChangeDetails` is exported.
- **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: shows the CLET logo by default (`logoSrc={null}` hides it), `onSignOut` and `signOutLabel` add a sign-out button for auth errors, `focusOnMount` (default `true`) moves focus to the heading on load, and the status code rises one digit at a time.
- **[RadioGroup](demo/docs/pages/radio-group.mdx)**: `aria-label` and `aria-labelledby` name the group.
- **MetricCards**: the tiles fade up one after another, 70ms apart (`--gsl-metric-cards-stagger`), off under reduced motion.
- **Motion**: one shared enter and exit for every floating panel (the `clet-float` class): a fade and slight scale from the trigger, drifting in from the side it opens on, timed by `--clet-motion-float-in` and `--clet-motion-float-out`, off under reduced motion. [`Dropdown`](demo/docs/pages/dropdown.mdx), [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx), [`CountrySelector`](demo/docs/pages/country-selector.mdx), [`NetworkOperator`](demo/docs/pages/network-operator.mdx), [`RoleSelect`](demo/docs/pages/role-select.mdx), the `TableFilter` popover and the notifications panel animate for the first time; [`Popover`](demo/docs/pages/popover.mdx), [`Combobox`](demo/docs/pages/combobox.mdx), [`Launchpad`](demo/docs/pages/launchpad.mdx), [`AppSwitcher`](demo/docs/pages/app-switcher.mdx), [`ProfilePopover`](demo/docs/pages/profile-popover.mdx) and the text-size popover move onto the shared motion.
- **noAnimate**: an opt-out prop on every animated field and panel ([`Popover`](demo/docs/pages/popover.mdx) content, [`Dropdown`](demo/docs/pages/dropdown.mdx), [`Combobox`](demo/docs/pages/combobox.mdx), [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx), [`CountrySelector`](demo/docs/pages/country-selector.mdx), [`NetworkOperator`](demo/docs/pages/network-operator.mdx), [`RoleSelect`](demo/docs/pages/role-select.mdx), [`DateSelector`](demo/docs/pages/date-selector.mdx), [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx), [`TimeSelector`](demo/docs/pages/time-selector.mdx), `TableFilter`, [`Launchpad`](demo/docs/pages/launchpad.mdx), [`AppSwitcher`](demo/docs/pages/app-switcher.mdx), [`ProfilePopover`](demo/docs/pages/profile-popover.mdx), `AppHeaderNotifications`, [`AppHeaderFontSize`](demo/docs/pages/app-header.mdx), `MetricCards`, [`ErrorScreen`](demo/docs/pages/error-screen.mdx)). It turns off every animation and transition on that element and inside it.
- **[Theme](demo/docs/pages/theme.mdx)**: `--clet-z-toast` (1500), the top of the z-index ladder.

- **InfiniteCursor**: the end of an infinite list in one component. Put it after the last row with `loadNext` and `enabled` (and `loading`); it holds the sentinel and the [`DotsLoader`](demo/docs/pages/dots-loader.mdx) itself and keeps loading while it stays in view. Recommended over `useInfiniteScroll` for new lists.
- **useInView**: whether an element is on screen (`root`, `rootMargin`, `threshold`, `once`, `enabled`). It powers `InfiniteCursor` and gates scroll-in animations; the infinite-scroll guide shows both, plus a `useInfiniteQueryEndpoint` hook for the starter's API client.
- **[Combobox](demo/docs/pages/combobox.mdx)**: `hasMore`, `onLoadMore`, `loadingMore` and `loadingMoreLabel` load long, server-backed option lists a page at a time as the list scrolls.
- **[LoginScreen](demo/docs/pages/login-screen.mdx)**: `variant="split"`, the CLET sign-in design: the building photo on the left under the fixed CLET mark with the headline at its bottom left, and a navy panel on the right with the Adinkra pattern, "Welcome back", the gold "Access the Platform" button, the footnote, a help line (`helpLabel`, `helpLink`) and policy links (`links`). The photo and pattern ship as defaults and are props (`backgroundImage`, `patternImage`). It stacks on phones.
### Changed

- **[Tabs](demo/docs/pages/tabs.mdx)**: the default `variant` is now `"flat-primary"` (was `"default"`). `flat` and `flat-primary` inset the pills 6px from the bar (was 4px), round the bar to 14px with 8px pills (concentric, a step under the 16px [`Card`](demo/docs/pages/card.mdx) corner; `--gsl-tabs-flat-radius` overrides it), and give the active background the small shadow in every sliding variant: `pill`, `flat` and `flat-primary` (`--gsl-tabs-active-shadow` overrides it). The bar and its content sit one section gap apart in every variant (`--clet-app-layout-body-gap`, 24px outside an [`AppLayout`](demo/docs/pages/app-layout.mdx)).
- **[Card](demo/docs/pages/card.mdx)**: the default card has no border and sits on the lightest shadow; `bordered` keeps the previous look.
- **[Theme](demo/docs/pages/theme.mdx)**: `--clet-shadow-soft` is now `0 0 4px 2px #0000000a` (was `0 0 10px rgb(0 0 0 / 10%)`), the lightest shadow. The header icon buttons, soft Table controls, the soft MetricCard, the launchpad trigger and the active Tabs pill all get lighter. `--clet-secondary` is now `#b8960c` in light and dark, and the `variant="plain"` `AppHeaderTitle` paints in it.
- **MetricCards**: the default variant renders as a `Card variant="panel"` with the items arranged in a grid of at most `columns`. Fewer cards than `columns` share the row; extra rows keep the column width.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: on phones every action stays in the bar at a compact size instead of folding into a "More actions" menu (`overflowLabel` is deprecated and has no effect). Header actions are 32px round buttons 12px apart. A long title truncates instead of running under the actions. While a header popover is open (profile, notifications, text size, apps, search results) the page behind it is dimmed.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: the avatar is two discs, a secondary outer disc and an inset primary disc ringed in the page colour; `--clet-profile-avatar-bg` defaults to `--clet-primary`. The role truncates to the name's width and the menu fits the viewport.
- **[Banner](demo/docs/pages/banner.mdx)**: `heading` is optional and almost never needed; put the message in `subtext`. The collapsed subtext is capped at two lines with a `max-height`, so a one-line message makes a one-line banner. On narrow widths the actions stack under the text on the right.
- **[ExpandableItem](demo/docs/pages/expandable-item.mdx)**: the content always sits on a tinted, rounded panel.
- **AppHeaderNotifications**: redesigned. The title row ("All notifications" by default) carries a search button, the filter tabs sit under it with an optional "Mark all as read" action, and each notification is a rounded tinted card: a bold title, the time and a green unread dot top right, and the message held to two lines. The list fades under the header and at the bottom edge, and `hasMore`, `onLoadMore` and `loadingMore` still load more as the panel scrolls. The panel is 380px wide by default (was 340px).
- **[Tabs](demo/docs/pages/tabs.mdx)**: a [`Badge`](demo/docs/pages/badge.mdx) in the active `flat-primary` tab turns light with primary text.
- **[SectionHeader](demo/docs/pages/section-header.mdx)**: the title and description stay on one line and crop with an ellipsis.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: the skeleton shimmer is dimmed on the rail.
- **[Launchpad](demo/docs/pages/launchpad.mdx)**: no role switcher children; on a phone the text-size, notifications and launchpad popovers share the same width.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: icons are Phosphor, the profile trigger truncates a long name or role instead of pushing the header, and the profile avatar has a ring.
- **[Popup](demo/docs/pages/popup.mdx)**: uses the normal surface colour, a larger radius, left-aligned text, a rule above the actions and the Phosphor X close button.
- **[HeroBanner](demo/docs/pages/hero-banner.mdx)**: on mount the colour gradient covers the full width, then slides back to its resting position. The name is larger (26px by default, `--clet-hero-banner-name-text-size`).
- **Bundle**: every top-level `forwardRef`, `memo` and `createContext` is annotated `@__PURE__`, and the slot-detection `componentId` tags moved into a pure `withComponentId` helper, so unused components tree-shake out of the root entry.
- **Assets**: images ship as files referenced with `new URL(..., import.meta.url)` instead of base64. `dist/index.js` drops from 2.7 MB to about 1.1 MB.
- **Fonts**: Lato and Roboto Serif are vendored (latin and latin-ext, woff2 only) and ship as files with Matimo; `dist/index.css` drops from 1.42 MB to about 300 KB. `@fontsource/lato` and `@fontsource/roboto-serif` are no longer dependencies.
- **BulkImportModal / ExportButton**: `papaparse`, `read-excel-file` and `write-excel-file` load with dynamic `import()` when a file is parsed or exported.
- **Lottie**: animations use the `lottie-web` light build, which never calls `eval`; `lottie-react` is no longer a dependency.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: the mobile drawer is `inert` while closed, moves focus inside on open, traps Tab, closes on Escape and returns focus to the button that opened it.
- **[Command](demo/docs/pages/command.mdx)**: an inline Command's results popover mounts only while open, so no Radix focus guards or unnamed dialog sit in the page while closed.
- **[Dropdown](demo/docs/pages/dropdown.mdx)**: `aria-labelledby` now reaches the trigger.
- **[Table](demo/docs/pages/table.mdx)**: the select and actions header cells carry visually hidden labels ("Select", "Actions").

- **[AppHeaderFontSize](demo/docs/pages/app-header.mdx)**: the text-size options are a real radio group (the kit [`RadioGroup`](demo/docs/pages/radio-group.mdx)): a radio on each row, arrow keys move the choice, and the group is named by the popover title. The "Aa" previews and labels are unchanged.
- **[PhoneNumberInput](demo/docs/pages/phone-number-input.mdx)**: the country picker fills the whole left segment of the field, full height, divided from the number by a line and rounded only on the outer corners; hover, focus and an open list shade the whole segment.
- **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: the root is a region named by the heading instead of `role="alert"`; the code is announced in the heading ("Error 404: ..."), buttons get a light focus ring on the dark frame, and reduced motion also stops the button lift.

- **[Launchpad](demo/docs/pages/launchpad.mdx)**: on phones the tiles centre in their columns, use the column's width (up to 112px), show names on up to two lines instead of cropping them, and the icon grows to 68px.
- **[Banner](demo/docs/pages/banner.mdx)**: the outlined banner sits on the card surface (was transparent). In dark mode the heading, subtext and close take the theme text colours, the accent and action take the status text colours, and the filled tints mix the status colour into the dark surface, so every part passes contrast.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: the plain header no longer flickers at the scroll threshold. It compacts past 40px and expands again only at the top (4px), shows the page context from 64px and hides it below 32px, and holds each change for 300ms (longer than the height transition) before re-reading the scroll position.
- **[DotsLoader](demo/docs/pages/dots-loader.mdx)**: the dots sprout in one after another with a slight overshoot, then run a smoother, slower (1.4s) wave of size and opacity. Colours and sizes are unchanged; reduced motion still shows them still.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: on phones the app switcher sits before the notifications bell (text size, app switcher, notifications, profile).
### Fixed

- **Accessibility**: the notifications and text-size popovers are named dialogs, the PhoneNumberInput country list is a named listbox inside a named dialog (it was a listbox holding a search field), and [`ErrorScreen`](demo/docs/pages/error-screen.mdx) is the page's `main` landmark.
- **Popover, Popup, Tooltip and toasts above modals**: `--clet-z-popover` is 1150 (was 1000), above the modal (1101) and below alerts, so a Cancel confirm or a menu opened from a modal form is no longer hidden behind it, and toasts read `--clet-z-toast` (1500) instead of a hardcoded `z-index: 1000`.
- **[Combobox](demo/docs/pages/combobox.mdx)**: the list's wheel handler is bound non-passively, so `preventDefault` takes effect and the page no longer scrolls under an open list.

### Deprecated

- **[AppHeader](demo/docs/pages/app-header.mdx)**: `overflowLabel` has no effect now that phones keep every action in the bar; the "More actions" menu is gone.
- **[Notice](demo/docs/pages/banner.mdx)**: use [`Banner`](demo/docs/pages/banner.mdx). Kept exported and working.

### Breaking

- **[Launchpad](demo/docs/pages/launchpad.mdx)**: the `children` prop (the [`RoleSelect`](demo/docs/pages/role-select.mdx) footer under the grid) is removed, with its divider. Put the role switcher in [`ProfilePopover`](demo/docs/pages/profile-popover.mdx) (header and sidebar footer) as the migration guide describes. On a phone the "See more" control now grows the panel in place ("See less" to collapse) instead of opening the modal.
- **[HeroBanner](demo/docs/pages/hero-banner.mdx)**: the `role` prop and the role line are removed; the banner shows a name only (`classNames.role` is gone too).
- **[BulkImportModal](demo/docs/pages/bulk-import-modal.mdx)**: `parseCsvText` now returns `Promise<string[][]>`.
- **[PhoneNumberInput](demo/docs/pages/phone-number-input.mdx)**: the default country is Ghana (`defaultCountry="GH"`, was `"US"`). Pass `defaultCountry="US"` to keep the old default.
- **AppHeaderNotifications**: the built-in tabs are All and Unread (were New and History), and the default `title` is "All notifications" (was "Notifications"). Unread items are no longer split from read ones; All shows everything.
- **[ErrorScreen](demo/docs/pages/error-screen.mdx)**: no longer `role="alert"`; tests that query the alert role should query the region by its heading.
- **[AppHeaderFontSize](demo/docs/pages/app-header.mdx)**: the options are radios (`role="radio"`, checked state) instead of buttons with `aria-pressed`.

## [2.4.3] - 2026-10-03

### Added

- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)**: read-only preview for PDF and images (`src` or `File`/`Blob`) via native browser embeds, plus an A4 page stack for React `children`. Export `DocumentViewerPage` for each sheet (multi-page invoices, etc.). Unsupported types show a clear fallback; toolbar download is enabled by default for URL/`file` sources and A4 React documents (A4 rasterizes sheets to a multi-page `.pdf`; `download={false}` hides it); no new dependencies.
- **[DocumentViewer](demo/docs/pages/document-viewer.mdx)**: multi-document gallery via `documents` (`DocumentViewerItem[]`) with toolbar prev/next, `"N of M"` status, and `index` / `defaultIndex` / `onIndexChange`. Arrow Left/Right when the preview region is focused. Single `src`/`file` and A4 APIs unchanged.

## [2.4.1] - 2026-09-24

### Added

- **[Tabs](demo/docs/pages/tabs.mdx)**: new `variant="flat"`, a soft bar with a sliding white pill and no dividers. Opt-in; `default`, `line`, and `pill` are unchanged.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: new `variant="inline"`, a compact horizontal row (icon, text, browse action) for form rows and modal bodies. Drag and drop, file cards, statuses, and the error dialog behave identically; with files the row stays a row (CSS-truncated name, inline size, button-height card); `variant="default"` is unchanged.
- **[ExpandableItem](demo/docs/pages/expandable-item.mdx)**: new expandable list-item card with a chevron toggle, optional title, and generic trailing slot (status text, button, badges, anything), plus a panel holding anything. Clicking anywhere on a collapsed header opens it; only the chevron folds it back; interactive children never toggle. Controlled (`expanded`/`onExpandedChange`) or uncontrolled (`defaultExpanded`), with `aria-expanded`/`aria-controls` and a `region` panel.
- **[Table](demo/docs/pages/table.mdx)**: `TableContent` picks its empty state from the URL by default. With a search term or filter values present it renders the filtered-empty state (`No matching results` with the `?` medallion and adjustment hint, overridable via `filteredEmptyText`/`filteredEmptyDescription`); otherwise the plain `emptyText` state. `emptyContent` and the legacy `emptyIcon` path win over both.
- **[Tabs](demo/docs/pages/tabs.mdx)**: new `useTabsState(paramKey, defaultValue)` hook returning URL-backed `[value, onValueChange]` shaped like `useState`, so the active tab survives reloads, restores from shared links, and follows back/forward. Wire straight into `Tabs value`/`onValueChange`; [`Tabs`](demo/docs/pages/tabs.mdx) itself is untouched. The `migrate` codemod reports (never rewrites) [`Tabs`](demo/docs/pages/tabs.mdx) elements whose value/onValueChange are local-state identifiers, naming the `useTabsState` switch per site.
- **[EmptyState](demo/docs/pages/empty-state.mdx)**: new `icon` prop rendering a small muted glyph in a circle instead of the default artwork (a text glyph or icon node). An explicit `illustration` (including `null`) always wins over `icon`.
- **AccessibleName**: new `src/types/accessible-name.ts` union ([`Dropdown`](demo/docs/pages/dropdown.mdx), [`Combobox`](demo/docs/pages/combobox.mdx), [`Dialog`](demo/docs/pages/dialog.mdx), [`Modal`](demo/docs/pages/modal.mdx), [`UploadField`](demo/docs/pages/upload-field.mdx), [`AppHeaderSearch`](demo/docs/pages/app-header.mdx) must carry exactly one of `aria-label`/`aria-labelledby`, and carrying neither is a type error). A control with a visible `<label>` points at it with `aria-labelledby` instead of growing a second invisible name. The `migrate` codemod reports unnamed pickers with file and line.
- **A11y tests**: new `dialog-a11y`, `app-header-search-a11y` and `contrast-tokens` suites covering the audit shapes (modality, search collapse focus, token contrast).
### Changed

- **[Table](demo/docs/pages/table.mdx)**: the soft pagination now uses `--clet-primary` for the current-page disc and the enabled Previous/Next chevrons instead of `--clet-info`. All soft page controls grow from 32px to 40px via `--clet-table-page-size`.
- **[SectionHeader](demo/docs/pages/section-header.mdx)**: the title now renders Matimo Medium at 28px with 100% line height (`--clet-section-header-title-size`).
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: the brand-rail mark renders at the Figma size, 130px by 66px with `object-fit: contain`.
- **[Launchpad](demo/docs/pages/launchpad.mdx)**: the default trigger icon is now a 2x2 box grid (outline style, matching the header icon treatment) instead of the 9-dot glyph.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: the 2.4 (`variant="plain"`) header styles `AppHeaderTitle` in Matimo Bold 24px secondary with capitalization, paints header icon-button SVGs at 20px as outlines (primary stroke, transparent fill), and hides the profile-trigger chevron.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: the 2.4 (`variant="plain"`) header rests at 100px and shrinks to 68.5px (72px while showing breadcrumbs) with a height transition once scrolled past the top (other variants never shrink). `AppHeaderTitle` takes `page`/`breadcrumbs`: the page context crossfades in with a slow rise once scrolled deep enough to cover the page title, and back out on scroll up. The collapsible [`AppHeaderSearch`](demo/docs/pages/app-header.mdx) no longer renders its X close button: the field collapses on blur or Escape, and `collapseLabel` is deprecated.
- **Dialog/Modal**: set `aria-modal` themselves, truthful to the Root's modality (a `modal={false}` Root never claims it), since Radix emits none and screen readers otherwise keep announcing the page behind the dialog.
- **Toolchain**: the pre-commit hook also runs the repo rules on staged files (nested controls, `role="button"`, unnamed pickers, dangling `aria-controls`, misplaced `aria-current`); `rules:check`/`rules:staged` scripts added and the prepublish gate includes `rules:check`.

### Fixed

- **[RoleSelect](demo/docs/pages/role-select.mdx)**: the role list caps at 320px (`--clet-role-select-menu-max-height`) and scrolls internally instead of growing unbounded.
- **[Modal](demo/docs/pages/modal.mdx)**: pointer and focus interaction inside floating panels (Combobox/Dropdown/Select/Popover content portaled to `document.body`) no longer counts as outside the modal, so the dialog stays open and no `preventClose` confirm fires. Genuine outside clicks behave as before.
- **[Combobox](demo/docs/pages/combobox.mdx)**: the option list keeps its manual wheel handling (cmdk lists do not scroll natively under the wheel in all hosts) with `overscroll-behavior: contain` added, so scrolling a long list inside a modal moves the list, not the modal body behind it. New "Inside a modal" docs example covers the pattern.
- **[Badge](demo/docs/pages/badge.mdx)**: `success`/`warning`/`error` text now reads the `--*-text` tokens instead of the fill tokens, so tinted badges meet contrast.

### Notes for agents

- **Header shell pattern**: the 2.4 shell pairs `AppHeader variant="plain"` with `Sidebar variant="brand"`. The header title is `AppHeaderTitle` with `page`/`breadcrumbs` (see `demo/components/DemoLayout4.tsx` `LayoutHeaderTitle`): pages publish their trail with `useBreadcrumbs([{ label, href }])` and the layout renders it into the header, which crossfades the page context in on deep scroll. Replicate this wiring rather than hand-rolling header titles.
- **Notice is deprecated, not removed**: still exported and rendered, but frozen. New work uses [`Banner`](demo/docs/pages/banner.mdx); `rfdui migrate` reports [`Notice`](demo/docs/pages/banner.mdx) sites with the variant mapping.
- **The codemod never runs itself**: `rfdui migrate` only acts when invoked. The Tabs URL-state scan reports candidate sites with file and line; it performs no rewrites.

## [2.4.0] - 2026-09-18

### Added

- **[Sidebar](demo/docs/pages/sidebar.mdx)**: new `variant="brand"`, the 2.4 rail : deep-navy surface with the Adinkra artwork docked right at full height, an image-only header (`SidebarBrand` renders the bundled CLET mark with no props; explicit `logo`/`title` still override), uppercase `#76808d` group labels, 36 px items and a white active pill with navy text. `variant="primary"` is frozen at the 2.3 look and `versions.css` keeps it there for pinned shells.
- **[HeroBanner](demo/docs/pages/hero-banner.mdx)**: edge-to-edge dashboard hero : greeting (default "Good morning,"), name, optional role, the current date (overridable), and preset artwork selected by index. All copy is props; only the date defaults and the images are presets. Built for the main dashboard page, placed under the page/section title.
- **[Banner](demo/docs/pages/banner.mdx)**: the page-level persistent notice, replacing [`Notice`](demo/docs/pages/banner.mdx) (now deprecated). `info`/`success`/`warning`/`danger` variants carry the colour through a 4 px accent bar, the background tint and the action link together, `heading`/`subtext` take the copy, `action` is the consumer's slot, and the dismiss button renders only when `onClose` is passed. `danger` renders `role="alert"`.
- **[EmptyState](demo/docs/pages/empty-state.mdx)**: illustrated empty state for tables and lists : artwork (the bundled CLET illustration by default), configurable `title`/`description`, and an optional `action` slot. `TableContent` renders it by default when `data` is empty; `emptyText` feeds the title, `emptyIcon` is the legacy path, and `emptyContent` takes a fully custom state. Headers keep rendering above it.
- **[AppHeaderSearch](demo/docs/pages/app-header.mdx)**: new `collapsible` mode : the field renders as a round trigger that swaps itself for the input on click (autofocused); Escape or the close button collapses and clears. Controlled (`collapsed`/`onCollapsedChange`) or uncontrolled (`defaultCollapsed`).
- **AppHeaderTitle**: the system title for the 2.4 header. The rail is image-only now, so the app's name renders here; the component carries the size, weight and spacing : drop it in, no styling needed.
- **[MetricCard](demo/docs/pages/metric-card.mdx)**: new `descriptionAdornment` prop : any node rendered left of the footer description (the dashboard set uses small coloured icons there).
- **Version pins**: [`AppLayout`](demo/docs/pages/app-layout.mdx) takes `version`, `VersionPin` wraps any subtree, and `src/styles/versions.css` freezes older releases additively : latest is the default, a pin restores a frozen look without forking markup. Exports: `CletVersion`, `LATEST_CLET_VERSION`, `isCletVersion`.
- **[Theme](demo/docs/pages/theme.mdx)**: Matimo is the unified 2.4 typeface : all four weights ship embedded in the published CSS, `--clet-font*` lead with it, and the 2.3 Lato/Roboto Serif stacks are frozen under the 2.3 pin. New `#0c4a6e` accents (hero scrim, Banner info, avatar fill) and the profile avatar now renders solid navy with a gold border.

### Changed

- **[Table](demo/docs/pages/table.mdx)**: `variant="soft"` is now the default on [`Table`](demo/docs/pages/table.mdx) and `TableContent` : tinted header band, hairline dividers, pill controls. The bordered grid survives as the explicit `variant="default"` (legacy, kept for 2.3 pins).
- **[Notice](demo/docs/pages/banner.mdx)** is deprecated in favour of [`Banner`](demo/docs/pages/banner.mdx); it still renders and is frozen for 2.3 pins.
- **CLI**: `rfdui migrate` now drives the 2.4 cut : `Sidebar primary→brand`, `SidebarBrand` collapses to the baked-in mark with the rail title promoted into an `AppHeaderTitle`, [`AppHeaderSearch`](demo/docs/pages/app-header.mdx) moves into the actions row as a collapsible trigger, `Notice→Banner` with variant mapping and `children→subtext`, [`MetricCard`](demo/docs/pages/metric-card.mdx) `icon` moves into a coloured `descriptionAdornment`, `emptyIcon` retires in favour of the default empty state, and hero-banner candidates are reported for the AI to triage down to the main dashboard.

### Deprecated

- **[Notice](demo/docs/pages/banner.mdx)**: use [`Banner`](demo/docs/pages/banner.mdx). See the Banner page for the mapping (`default/info→info`, `error→danger`, `leftBorder`/`dashed`/`icon`/`color` have no equivalent).

### Added

- **[Theme](demo/docs/pages/theme.mdx)**: the accessibility text size now lives on `ThemeProvider`, beside the colour mode, so an app that already has the provider gets it with nothing extra to mount. Four steps, `sm`, `md`, `lg` and `xl`, where `md` is the shipped default and reproduces today's sizes exactly. `useTheme()` returns `fontSize` and `setFontSize`, and `useFontSize()` is the narrower hook for a control that only needs those two. The step persists under `clet-font-size` and takes `fontSize`/`onFontSizeChange` for controlled use, matching how the colour mode already works.
- **[Theme](demo/docs/pages/theme.mdx)**: new `--clet-text-scale` global token, the multiplier every `--clet-text-size-*` step is now defined against. `ThemeProvider` writes `data-clet-font-size` to the `documentElement` rather than to its own wrapper element, which is what lets portaled surfaces (dropdown and combobox menus, dialogs, sheets, tooltips, the command palette) scale with the page instead of staying behind at the default. It is deliberately not mapped into Tailwind: it is a multiplier rather than a length, and it is already baked into the `--text-*` utilities through the size tokens.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: file names are now checked before a file is accepted, and a selection containing an unsafe name is refused whole rather than partly. Four cases are caught: a NUL or other C0 control character (the poison-null-byte trick, where `shell.php\0.jpg` truncates in a C string API so the extension a server validates is not the one it writes), a path separator that lets a name escape its directory, a bidirectional override that reorders the rendered text so the real extension reads as something harmless, and an empty name. The rejected name is echoed back with the offending characters replaced by `U+FFFD`, since printing it verbatim would let a bidi override disguise it inside the error dialog too. The rule is exported as `findUnsafeFileNameReason` and `isSafeFileName` so an app can run it before calling its own API. This is defence in depth, not a security boundary: anything in the browser is bypassed by posting to the API directly, so the server has to run the same check.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: new `subtitle` prop, so the hint under the title can be written by the consumer instead of only derived. Pass `""` to drop the line entirely. The derived text remains the default.
- **[AppHeaderFontSize](demo/docs/pages/app-header.mdx)**: new component, an "Aa" trigger that opens the text-size picker, sized for `AppHeaderActions` and conventionally placed just before `AppHeaderNotifications`. Options are exposed as a radio group with the active step marked, and each one previews its own size. It reads the size from `ThemeProvider` and renders nothing when there is no provider above it, rather than throwing.
- **Layout shell**: the brand colour moved from the top bar onto a full-height rail. [`AppLayout`](demo/docs/pages/app-layout.mdx)'s default arrangement is now flush, the sidebar runs the full height against the viewport edge and the header spans the top of the content column only, with nothing inset or rounded, and it pairs with a new `Sidebar variant="primary"` and a redefined `AppHeader variant="plain"`. Adopt the three together.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: new `variant="primary"`, the brand rail. `--clet-primary-surface` background, on-primary text, flush edges and no border, a translucent hover and active pill with an inset outline, uppercase group labels, and a fold chevron that points up while a group is open. Every value repaints one of the existing `--clet-sidebar-*` override points rather than introducing a parallel set, so `cletTheme({ components: { sidebar: … } })` re-themes the rail through the documented token names. The foreground scale derives from `--clet-on-primary` at decreasing opacities, and the focus ring is forced to `--clet-on-primary` because `--clet-focus` resolves to the rail's own background.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: new `variant="primary"`, square edges, brand background, on-primary text. This is what `variant="plain"` used to be; see Changed below.
- **[AppLayout](demo/docs/pages/app-layout.mdx)**: new `variant="panel"`, the pre-2.3 default, where the sidebar, header and content float as inset rounded panels. `variant="stacked"` is unchanged.
- **[Theme](demo/docs/pages/theme.mdx)**: new `--clet-primary-surface` global token (plus the `--color-primary-surface` Tailwind mapping) for brand-coloured chrome, the primary rail and the primary header. It equals `--clet-primary` in light and deepens in dark, where `--clet-primary` lightens for contrast against dark text surfaces and would otherwise make a full-height rail the brightest thing on screen.
- **[MetricCard](demo/docs/pages/metric-card.mdx)**: new `variant="soft"`, the current preferred card. Borderless on a `--clet-shadow-md` lift, carrying the same `--clet-radius-xl` corner the [`Card`](demo/docs/pages/card.mdx) component uses so a row of metrics and a card below them share one radius, with a brand watermark bleeding off the bottom-right corner and clipped by the card's own overflow. Five marks ship with it (`rings`, `lattice`, `quatrefoil`, `bird`, `crossed`) at ~17 kB each. `mark` takes an id, a node of your own, or `false`; omit it and one is chosen by hashing `label` with FNV-1a, so the same label always draws the same mark and a row of differently-labelled cards spreads across the set without anyone picking. Both of the mark's offsets derive from `--clet-metric-card-mark-size` at a fixed 3:1 right-to-bottom ratio, so scaling it keeps the crop identical. The title also drops the eyebrow treatment here and reads as a card heading.
- **[Table](demo/docs/pages/table.mdx)**: new `variant="soft"` on the root, and a matching `TableContent variant="soft"`. The header puts filters on the left and inputs on the right, rounds the filter trigger, search field and dropdowns into pills on a faint shadow, and the pagination draws the current page as a filled `--clet-info` disc with Previous/Next collapsed to their chevrons. All of it reaches those controls by drilling down from the root class rather than swapping in different components, so [`Dropdown`](demo/docs/pages/dropdown.mdx), `TableSearch` and `TablePagination` keep their own APIs, URL state and keyboard behaviour. `TableContent variant="soft"` drops the outer border for a tinted header band and hairline row rules.
- **[Theme](demo/docs/pages/theme.mdx)**: new `--clet-shadow-soft` global token (`0 0 10px rgb(0 0 0 / 10%)`, plus a `--shadow-soft` Tailwind mapping), an even, directionless lift shared by every surface in the soft design language, so a row of metric cards and the filter pills below them sit on exactly the same shadow rather than two that nearly match.
- **[Theme](demo/docs/pages/theme.mdx)**: new `--clet-info` / `--clet-on-info` global tokens (plus `--color-info` / `--color-info-foreground` Tailwind mappings) for the "you are here" blue, deliberately not `--clet-primary`, since the brand navy reads as chrome where a selected page needs to read as a live state.
- **AppHeaderNotifications**: the popover is now split by pill tabs, **New** for unread, **History** for the rest, partitioned from the `unread` prop on each `AppHeaderNotificationItem`, with an empty state per tab. A popover whose children aren't `AppHeaderNotificationItem`s can't be partitioned, so it renders as one untabbed list exactly as before.
- **SidebarFooter**: `children` is now optional. With none, the footer renders the CLET wordmark, so the rail always has a bottom anchor instead of trailing off into empty space; any child replaces it. Sized by `--clet-sidebar-wordmark-size` and hidden when the rail is collapsed.
- **CLI**: new `rfdui migrate` codemod for the shell change. Rewrites [`AppLayout`](demo/docs/pages/app-layout.mdx)/[`AppHeader`](demo/docs/pages/app-header.mdx)/[`Sidebar`](demo/docs/pages/sidebar.mdx) variants across an app, either adopting the new shell (default) or pinning the old appearance (`--preserve`); a dry run until `--write`. It parses JSX with the TypeScript compiler resolved from the app being migrated, so multi-line props, aliased imports and same-named local components are all handled correctly, and anything it cannot decide safely, a computed `variant`, a namespace import, a bare `<Sidebar>` whose layout may not have gone flush, is reported with a file and line instead of guessed at. It also carries the mechanical half of the v1 to v2 migration: `AppHeaderProfile` becomes [`ProfilePopover`](demo/docs/pages/profile-popover.mdx) (import, both JSX tags, the `onProfileClick`/`onSettingsClick`/`onHelpClick` callbacks, and the dead `headerAction` prop), and `gslTheme` plus every `Gsl*` type alias become their `Clet*` equivalents. It refuses to rename into an existing binding, and leaves `.gsl-*` class names alone, they are a permanent alias, and a blind prefix swap would also rename a consumer's own `gsl-`-prefixed classes. Everything needing a judgement call, an [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) grid to re-author, a `selectable` table's dropped kebab column, brand token overrides to keep or drop, a deprecated [`CountrySelector`](demo/docs/pages/country-selector.mdx)/[`NetworkOperator`](demo/docs/pages/network-operator.mdx), is reported rather than rewritten, and the migration guide is now written around running it.
- **[AppLayout](demo/docs/pages/app-layout.mdx)**: new `hideHeader` and `hideSidebar` booleans. Either one drops that region whatever children were passed: the wrapper element is not emitted, no column or row is reserved, and the content takes the space. The children are untouched, so the same tree renders whole when the flags are off. Written for federated apps, where a remote renders the same layout with the flags on and the host draws the chrome once. `SidebarProvider` and `BreadcrumbProvider` stay mounted either way, so `useSidebar()` and `useBreadcrumbs()` keep working in a remote whose sidebar the host owns.
- **TableFilter**: filter fields are now checked in development. Every field that takes a value has to declare `name` (the filter key), and every `f_*` param in the URL has to be carried by a field rendering that same value. Each violation is reported to the console naming the field and the fix. A field without a `name` keeps its value to itself, never reaches the table's state and is left behind by "clear", which until now failed silently.
- **[Hooks](demo/docs/pages/hooks.mdx)**: new `useTableFilterReset` and `TABLE_FILTER_RESET_EVENT` exports, the signal a `TableFilter` dispatches when "clear" is pressed. The kit's own filter fields answer it; a custom field subscribes with the hook.

### Changed

- **[AppLayout](demo/docs/pages/app-layout.mdx)**: `variant="default"` changed meaning. It used to be the inset rounded-panel arrangement, which is now `variant="panel"`; the default is the flush shell. Every `<AppLayout>` without a variant takes the new look on upgrade, `rfdui migrate --preserve` pins them all back to `"panel"`.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: `variant="plain"` changed meaning. It used to be the brand-coloured bar, which is now `variant="primary"`; `"plain"` is the page surface with ordinary text and one hairline along the bottom. Existing plain headers go from coloured to quiet on upgrade, which is the point of the change, `rfdui migrate --preserve` moves them to `"primary"` instead. The two hardcoded `rgb(255 255 255 / 15%)` hover washes moved with it and are now `color-mix` on `--clet-on-primary`, exposed as `--clet-app-header-hover-bg`.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: the brand-coloured bar (now `variant="primary"`) paints `--clet-primary-surface` rather than `--clet-primary`, so it matches the rail and stops rendering as a bright band in dark mode. Light mode is unchanged.
- **[AppLayout](demo/docs/pages/app-layout.mdx)**: the sidebar column now stacks one level above the header rather than at the same level. At equal z-index the header won on DOM order, and an opened mobile drawer slid out underneath it.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: `mobileHeader` auto-injection now applies to `variant="primary"` as well as `variant="plain"`. A sidebar that supplies its own `SidebarHeader`, the usual composition on the rail, still opts out, as before.
- **Docs**: the page-composition rules describe the new shell. Branding moved from `AppHeaderBranding` to a `SidebarHeader` on the rail; `SidebarFooter` is still never omitted, but the identity block now belongs in exactly one place, a `variant="full"` header popover with a wordmark in the footer, or a footer popover with a `variant="avatar"` header, rather than always in the footer.
- **TableFilter**: `variant="spread"` is now honoured for up to two fields. A filter holding a third groups itself back into the popover behind one trigger, whatever the markup asks for, and says so once in the dev console. Three controls laid out inline stop reading as a filter row and start competing with the search field beside them; on a narrow viewport they wrap into a stack of dropdowns above the data. The fields, their names, their URL keys and "clear" are identical in both variants, so only the presentation moves. `page-composition-table-filter-count` is the matching rule for new work.
- **TableFilter**: "clear" now empties every named field, including controlled ones a native form reset cannot reach, instead of restoring the value a [`Dropdown`](demo/docs/pages/dropdown.mdx) happened to mount with. It also deletes only the filter params the form owns, so a param belonging to something else on the page survives; it used to drop every `f_*` key and rewrite them from the form, destroying any it had no field for.
- **TableFilter**: the `spread` row stays inline with its content at desktop widths and stacks only in the mobile block, rather than wrapping fields onto their own lines. The "clear" action renders only when a filter is actually applied.
- **[BulkImportModal](demo/docs/pages/bulk-import-modal.mdx)**: spreadsheet parsing no longer uses the `xlsx` package, whose npm release is frozen at 0.18.5 with an unpatched CVE. `.csv` files parse with `papaparse` and `.xlsx` with `read-excel-file`, both optional peers to install alongside the library. **BREAKING**: legacy `.xls` files are refused with a re-save-as-`.xlsx` hint instead of parsed, since the new reader only supports the modern format.
- **[ExportButton](demo/docs/pages/export-button.mdx)**: `exportToXlsx` now writes through the `write-excel-file` optional peer instead of `xlsx`, and is async, so `await` it when calling it directly rather than through [`ExportButton`](demo/docs/pages/export-button.mdx).
- **Toolchain**: major bumps for the dev/build line : `vite` 6 to 8, `typescript` 5.9 to 6.0, `vite-plugin-dts` 4 to 5, `jsdom` 29 to 30, `@testing-library/jest-dom` 6 to 7. Three compat fixes came with them: the build script no longer assumes the `next` CSS asset name, `tsconfig.build.json` sets `rootDir` explicitly, and `*.css` side-effect imports have a shorthand ambient declaration. `@types/mdx` is now an explicit dev dependency (two docs files import `mdx/types` from it; it previously resolved only by accident).
- **[AppHeaderSearch](demo/docs/pages/app-header.mdx)**: `collapsible` now collapses back to the icon button when focus leaves the field : expanding still autofocuses the input, but the field no longer stays open after you click away. Escape and the close button behave as before.

### Removed

- **BREAKING. LogoLoader**: removed at 2.3, along with its docs page, its bundled mark and every `--clet-logo-loader-*` token. Anything importing `LogoLoader` will not compile against this release.
- **BREAKING. Card**: `loading`, `loadingLabel` and `loadingMinHeight` are removed with it, so a card no longer swaps its children for a loader. Use the loading state of the component inside it (`TableContent`, [`MetricCard`](demo/docs/pages/metric-card.mdx), [`Launchpad`](demo/docs/pages/launchpad.mdx), [`ProfilePopover`](demo/docs/pages/profile-popover.mdx)), or supply your own.

### Fixed

- **[Theme](demo/docs/pages/theme.mdx)**: the unified typeface is applied, not just declared. The `--clet-font*` tokens named Matimo but nothing put a `font-family` on the theme wrapper, so every component had to declare its own and any text outside those declarations inherited the host app's body font. The wrapper applies `--clet-font-body` now, and a zero-specificity reset makes `button`, `input`, `select` and `textarea` inherit it: form controls never inherit from the cascade, which is how the Launchpad's tile buttons rendered in the browser default while the modal title beside them rendered Matimo. The reset is unscoped because Radix portals mount to `document.body`, outside every wrapper, and the portal roots already declare the family for their contents to inherit.
- **Version pins**: the frozen 2.3 type stacks actually freeze now. `base.css` re-declared the Matimo tokens on `.clet-theme` itself, and a direct declaration on the wrapper beats anything a `VersionPin` ancestor passes down by inheritance, so a pinned shell kept rendering Matimo no matter what `versions.css` said. The font tokens live on `:root` alone, the same place `--clet-text-scale` already occupied for exactly this reason, and themed subtrees inherit them: a `data-clet-version="2.3"` wrapper now resolves Lato body and Roboto Serif headers inside, and an unpinned app is unchanged. The Matimo webfont itself was already embedded (all four faces ship as data URIs inside the published `dist/index.css` and `dist/next.css`), so no consuming-app font setup was ever needed; the code comment claiming otherwise is corrected.
- **Every component**: text sizes are tokenised. 150 `font-size` declarations across 36 component stylesheets hardcoded a pixel literal, and 7 more sat behind component tokens that terminated in one, so only about a quarter of the library's text answered to the size tokens at all. Values already on the global scale now read the matching `--clet-text-size-*` token; the off-scale ones (10, 11, 15, 18, 28, 32 and 40px) each gained a scale-aware component token declared on `:root` in that component's own stylesheet, so it inherits into portaled parts and a `cletTheme()` override at the component selector still wins. Every value is identical at the default step, so nothing moves until someone changes the setting. `Avatar` also stopped setting `fontSize` inline for its named sizes, which had been silently overriding the stylesheet's own `--sm`/`--md`/`--lg` rules and making them dead code.
- **Controls**: a control that carries text no longer clips it as the text grows. 27 fixed `height` declarations on inputs, triggers, filter and pagination chrome, and the bulk-import grid became `min-height` at the same value, matching what [`Button`](demo/docs/pages/button.mdx) already did. `.clet-launchpad__name` was the worst case, a 16px box holding one clamped line. The six pixel `line-height` values in [`UploadField`](demo/docs/pages/upload-field.mdx) are now unitless, and the three virtualisers that assumed a 44px row ([`Table`](demo/docs/pages/table.mdx), and the bulk-import validate and header-select steps) read the text scale, since a row estimate that drifts from the rendered height overlaps rows.
- **[QuickActions](demo/docs/pages/quick-actions.mdx)**: the item description was `--clet-text-muted` on the tinted item background, which measures 2.03:1 against it, well under the 4.5:1 WCAG AA floor for text that size, and read as barely-there grey. It takes `--clet-text-secondary` now, and steps up to `--clet-text` on hover, where the stronger tint would otherwise eat the gain back. Measured 4.83:1 at rest and 4.97:1 hovered in light, 6.46:1 and 15.04:1 in dark. The hover tint itself is unchanged, so the affordance keeps its strength.
- **[UploadField](demo/docs/pages/upload-field.mdx)**: the support text names every format in `accept` rather than the first one it recognised. The derivation was an ordered if-chain that returned on its first hit, so `accept=".pdf,.jpg,.jpeg"` announced "Only PDF files are supported" and quietly dropped the images, which is how a field that legitimately takes evidence photos ends up looking like it rejects them. It now reads each entry, so that case says "Only PDF and JPG files are supported". The chain also had no `.jpg`, `.jpeg` or `.png` branch at all, so those fell through to printing the raw attribute back at the user ("Only .jpg,.png are supported"), and with no `accept` it produced "Only any files are supported"; there is now nothing printed when there is nothing to say. `accept` still filters only the OS picker, not a drop, which is now documented rather than implied.
- **TableFilter**: the scroll region is scoped to the popover, so `variant="spread"` no longer clips the shadows on the controls it lays out inline. The two variants share a class for the fields wrapper, and an `overflow` on it turns the header row into a clipping box: on a soft table, where every control sits on `--clet-shadow-soft`, that sliced the shadow off each pill. Setting one axis is enough to cause it, since the other computes from `visible` to `auto`.
- **TableFilter**: the popover caps its height and scrolls instead of running off the screen. A filter with many fields used to grow until the Apply button was somewhere below the fold with no way to reach it. The fields area scrolls between a pinned header and a pinned Apply button, capped by `--clet-table-filter-content-max-height` (400px) and clamped to the space Radix reports as available, so it stays inside the viewport near the bottom of the page as well. `variant="spread"` renders no popover and is unaffected.
- **AppHeaderBranding**: the separator between title and subtitle inherited the document's default size rather than taking one from the token scale, so it stayed put while the two things it divides moved.
- **Dependencies**: cleared all 18 open Dependabot alerts (`pnpm audit` reports zero). `next` 16.3.1 to 16.3.5 (two critical RCEs), `vitest` to 4.1.11, `stylelint` to 17.15.0, and new `pnpm-workspace.yaml` overrides lifting `fast-uri`, `browserslist`, `hono`, `qs` and `js-yaml` to their patched lines. `next` is now an explicit dev dependency so the local copy tracks security fixes instead of floating on the peer range.
- **TableSearch**: the field stretched to match the tallest thing beside it in the header row, so a filter block that wrapped onto three lines turned the search into a tall pill. It is sized by its own content now, and it no longer gives up width to a neighbour.
- **[Tabs](demo/docs/pages/tabs.mdx)**: the pill variant's list carried a `margin-bottom` on top of `.clet-tabs`' own flex row gap, so the panel sat ~31px below the tabs instead of the intended 15px. The margin is gone; the container's gap is the single source of that spacing.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: the footer no longer draws a top border, and `SidebarHeader`'s title takes the heading face (`--clet-font-header`) by default instead of body copy, so a brand row matches the footer wordmark without the consuming app setting a font.
- **[Launchpad](demo/docs/pages/launchpad.mdx)**: the trigger painted `--clet-on-primary` (white) and hovered to a hardcoded `#fff3`, on the assumption it always sat on a brand-coloured header. On any light surface the icon was invisible. It now uses `--clet-text-secondary` with the standard hover, matching [`AppSwitcher`](demo/docs/pages/app-switcher.mdx), and the primary header re-applies the on-primary foreground.
- **SidebarCollapse**: rendered a structural null-vs-button branch straight off the media query, so a static-prerendered page hydrated with a mismatch at mobile widths. It now waits a render past mount, like `SidebarOverlay` and [`AppHeader`](demo/docs/pages/app-header.mdx) already did. `SidebarTrigger` carried the mirror image of the same defect and got the same fix.

## [2.2.0] - 2026-08-01

### Added

- **[TimeSelector](demo/docs/pages/time-selector.mdx)**: new time picker for choosing an hour and minute, built on `@radix-ui/react-popover` and sharing [`DateSelector`](demo/docs/pages/date-selector.mdx)'s trigger, spacing, and token set. Two panel layouts via `variant`: `wheel` (three scroll-snapping columns : hour, minute, AM/PM : behind a centred selection band) and `clock` (editable hour/minute fields above an analog dial that advances from hours to minutes after an hour is picked). `hourCycle` switches between 12- and 24-hour scales (the `clock` dial splits 24 hours across two rings), `minuteStep` sets the `wheel` column's increment, and edits stay pending until Save/Apply so `onChange` fires once with a confirmed `TimeValue`. `forwardRef`, `classNames` for every part, `invalid`/`disabled`, responsive from 320px.

### Changed

- **[Tabs](demo/docs/pages/tabs.mdx)**: the tab content panel is now transparent instead of painting the base background, so it inherits whatever surface it sits on (e.g. inside a [`Card`](demo/docs/pages/card.mdx)).
- **[Launchpad](demo/docs/pages/launchpad.mdx)**: `children` (the [`RoleSelect`](demo/docs/pages/role-select.mdx)) is now optional instead of required. Omitting it renders the panel without the footer and its divider. Previously omitting it was a type error.
- **Docs**: dropped the page-composition rule requiring [`RoleSelect`](demo/docs/pages/role-select.mdx) in all three of [`Launchpad`](demo/docs/pages/launchpad.mdx), the header [`ProfilePopover`](demo/docs/pages/profile-popover.mdx), and the sidebar footer [`ProfilePopover`](demo/docs/pages/profile-popover.mdx). Placement is now a per-system choice; the rule only asks that shared state be wired through when it does appear in more than one place.

## [2.1.2] - 2026-08-05

### Fixed

- **TableSearch**: the search field rendered at full page height in Safari. `.clet-table__search` used `height: stretch`, which Safari resolves against the block containing block instead of the flex header row; replaced with `align-self: stretch` plus a `min-height: 36px` floor, so the field is the same height in Safari and Chromium.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: same fix applied to the header search trigger (`.clet-app-header-search` and its inner input wrapper), which carried the same `height: stretch` declaration.

## [2.1.1] - 2026-07-25

### Added

- **MetricCards**: new grid wrapper component that lays out [`MetricCard`](demo/docs/pages/metric-card.mdx) children in a responsive grid (4 columns → 2 columns at 1200px → 1 column at 768px). `forwardRef`, `classNames.root`, `className`.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: `hideThemeAction` and `themeAction` props : the theme toggle in the popover header can now be hidden (with `hideThemeAction`) or replaced with a custom element (with `themeAction`). Pass `null` as `themeAction` to render nothing in that slot.

### Fixed

- **[Tabs](demo/docs/pages/tabs.mdx)**: minor CSS refinement for pill variant spacing.

## [2.1.0] - 2026-07-25

### Added

- **[PageSection](demo/docs/pages/page-section.mdx)**: new wrapper component that applies consistent vertical spacing between page sections via `--clet-app-layout-body-gap`. Replaces ad-hoc `margin-bottom` on section divs. `forwardRef`, `classNames.root`, `className`.
- **[QuickActions](demo/docs/pages/quick-actions.mdx)**: new dashboard component featuring a responsive tile grid (1/2/3 columns) and an optional "Customize" dialog for toggling action visibility. Each tile shows a primary-colored icon circle, label, and optional description. Fully controlled via `actions`, `customizable`, `hiddenIds`, and `onToggleVisibility` props.
- **Demo**: enhanced `Dashboard2Page` with QuickActions, Tabs (pill variant), Timeline audit trail, and PageSection-wrapped sections. Added `UserCreatePage` (multi-step stepper form with zod validation) and `UserDetailPage` (profile card + timeline + quick actions). Updated `DemoLayout2` sidebar nav with Users links. New docs pages: `page-section.mdx`, `quick-actions.mdx`, `dashboard-patterns.mdx`.

### Changed

- **[Card](demo/docs/pages/card.mdx)**: new `bordered` prop : when set, adds a 1px solid border using the `--clet-border` token. Header margin-bottom reduced from 24px to 16px for tighter spacing.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: plain variant background now defaults to `--clet-surface-card` instead of `--clet-bg`, so the sidebar reads flush with the adjacent card surface. Overlay z-index now references `--clet-sidebar-z` instead of `--clet-z-overlay`, matching the mobile drawer's own stacking token.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: new `mobileHeader` prop : when `variant="plain"` and the consumer hasn't already added a `<SidebarHeader>` child, the library auto-wraps the provided content in a `SidebarHeader` with the built-in `clet-sidebar__header--mobile-only` class (hidden on desktop via the existing `@media (width >= 769px)` block in `src/components/sidebar/styles/sidebar.css`). The consumer is responsible for providing the brand content (typically a `SidebarBrand` with the same logo/title as the sibling [`AppHeader`](demo/docs/pages/app-header.mdx)'s `AppHeaderBranding`) : [`AppLayout`](demo/docs/pages/app-layout.mdx) does not auto-extract it, since the header and sidebar are intentionally separate visual contexts with different styling. The previous migration recipe that required a hand-written `@media` rule to hide the consumer-supplied `SidebarHeader` no longer applies; the class is library-native.
- **[Sidebar](demo/docs/pages/sidebar.mdx)**: the mobile backdrop is now rendered internally by [`Sidebar`](demo/docs/pages/sidebar.mdx) as a sibling of the `<aside>`, so explicit `<SidebarOverlay />` usage is no longer required (still exported for backward compatibility; harmless if duplicated : two stacked overlays both close the drawer on click, no visual artifact).
- **[Launchpad](demo/docs/pages/launchpad.mdx)**: the top-right expand button (always rendered, `Maximize2` icon) is back, and a new muted "See more" line lives under the grid (between the grid and the role switcher, rendered only when `apps.length > 9`) : both controls open the same scaled-up expanded modal showing every app in `apps` uncapped. The under-grid "See more" is a real button (keyboard-focusable, click opens the modal) styled as plain muted text (full-width, centered, no border/background) so it reads as a hint rather than a primary action. Dropped the previous `MoreHorizontal` "More" tile that took the 9th grid slot : the cap is now a clean 9 apps, and the under-grid "See more" line is the overflow indicator.
- **[DateSelector](demo/docs/pages/date-selector.mdx)**: the calendar header title is now clickable and opens a 3-level picker (day / month / year) inspired by iOS and Material patterns. Click the title in day view for a 3×4 month grid; click again for a 3×4 year grid. Month and year cells use the same selected/today/disabled styling as day cells. Navigation arrows adapt per level (month, year, or decade step). The popover re-opens at the selected date's period. Added `calendarMonthGrid`, `calendarMonth`, `calendarYearGrid`, `calendarYear` to `DateSelectorClassNames`.
- **[MetricCard](demo/docs/pages/metric-card.mdx)**: label color tokens swapped between `default` and `outline` variants : the `default` variant label now reads `--clet-secondary` (gold) and the `outline` variant reads `--clet-text-secondary`, making visual hierarchy consistent across both variants.
- **Demo**: `Dashboard2Page` table wrapped in `<Card bordered>` for a contained card-style layout. `DemoLayout2` sidebar now includes a mobile-only `SidebarHeader` with `SidebarBrand` for the app logo and title on small viewports.
- **Demo**: migration guide updated with the new Card bordered and sidebar mobile-header patterns.

### Fixed

- **[Sidebar](demo/docs/pages/sidebar.mdx)**: removed the `document` click-outside listener that was racing the [`AppHeader`](demo/docs/pages/app-header.mdx)'s mobile hamburger trigger : when the user clicked the hamburger to open the drawer, the document-level `click` handler fired on the same event and immediately re-closed it. The `SidebarOverlay` (now rendered internally on mobile) remains the close path. Clicking the hamburger in the [`AppHeader`](demo/docs/pages/app-header.mdx) on a mobile viewport now reliably opens the drawer.
- **[Combobox](demo/docs/pages/combobox.mdx)**: mouse-wheel scrolling now works on the option list. An `onWheel` handler manually manages `scrollTop` to work around `cmdk`'s non-intercepted scroll behavior.

## [2.0.2] - 2026-07-23

### Changed

- **[Sidebar](demo/docs/pages/sidebar.mdx)**: mobile drawer now uses a dedicated `--clet-sidebar-z` token defaulting to `10000` so it layers above headers, command popovers, and table bulk-action bars in responsive layouts.
- **[Table](demo/docs/pages/table.mdx)**: header bar stacks into a column below `1024px`, with actions wrapping beneath the search/filter row for smaller screens.

### Fixed

- **Lottie animations**: [`BulkImportModal`](demo/docs/pages/bulk-import-modal.mdx) and `ProgressModal` now load `lottie-react` only on the client, preventing `lottie-web` canvas initialization crashes during SSR/static builds and test imports.

## [2.0.1] - 2026-07-16

### Added

- **New auto-installed `image-to-components` skill** (alongside `rfdtech-ui`, via `rfdui setup`): given a screenshot, image, mockup, or textual description of a screen to build, decompose it and map every element to an existing `@rfdtech/components` component/variant via the MCP (`search_components`, `get_component_types`, `get_component_examples`, `get_rules`) before writing any markup. Composes pages exclusively from matched components; if an element has no match, it stops and asks the user rather than hand-rolling custom UI : custom UI is only built when explicitly requested. Installed to `.claude/skills/image-to-components/`, `.cursor/rules/image-to-components.mdc`, and `.ai/image-to-components.md` for Claude Code, Cursor, and other tools respectively.
- **[`Switch`](demo/docs/pages/switch.mdx)**: new binary on/off toggle built on `@radix-ui/react-switch` (new peer dependency), matching the [`Checkbox`](demo/docs/pages/checkbox.mdx) authoring pattern (plain function component, `label`/`labelPosition` for a "Switch + Text" variant, `classNames` slot map for `root`/`track`/`thumb`/`label`). 44×24 track, checked state uses `--gsl-primary`, all colors/sizes tokenized (`--gsl-switch-*`).
- **[`Notice`](demo/docs/pages/banner.mdx)**: new boxed, persistent callout (`variant`: `default`/`info`/`success`/`warning`/`error`, `title`, `icon`, `leftBorder`, `dashed`, `color` escape hatch for a custom accent). No new brand colors : variants reuse `--gsl-primary`/`--gsl-success`/`--gsl-warning`/`--gsl-error`, tinted via `color-mix()` like [`Badge`](demo/docs/pages/badge.mdx). `role` defaults to `"alert"` for the `error` variant, `"status"` otherwise.
- Docs: `role-select.mdx` now has a real runnable preview (was a static, non-interactive code block only) and its `title` prop default is corrected to `"View as"` (was incorrectly documented as `"Role"`). `dropdown.mdx` gained a preview for the `disabled` state and turned its `formatOption` custom-rendering sample into a runnable example instead of a static snippet. `popup.mdx`'s variants example now matches the actual design spec : title/description/body combinations × row/stack footer layouts (title+description with row or stack buttons, an optional input body, description-only, title-only with a single button) : replacing an earlier example that didn't reflect the real variant set. `upload-field.mdx` gained a `multiple` mode preview.
- **[`UploadField`](demo/docs/pages/upload-field.mdx)**: new optional `fileStatuses` prop overlays a per-file `"uploading"` (progress bar + cancel), `"completed"` (green check + existing trash icon), or `"failed"` (red-bordered card + "Try Again") state, index-aligned with `value` : omit it entirely for the unchanged default attach/remove look. New `onCancel`/`onRetry` callbacks. The file-type icon logic is now also exported standalone as `FileFormatIcon`. Fixed the inline PDF icon's hardcoded `#dc2626` to `var(--gsl-error)`.
- **[`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx)**: flags are now real SVG icons from the new `country-flag-icons` dependency (each rendered with `role="img"` + a `"{country} flag"` aria-label), replacing the previous emoji flags : consistent rendering across OSes/browsers instead of relying on platform emoji support. [`CountrySelector`](demo/docs/pages/country-selector.mdx)'s emoji flags are unchanged (see its deprecation note below).
- **[`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx)**: new optional `presets` prop : renders a left rail of quick-select presets (`{ label, getRange }`) and a "Range: ..." footer summary. Selecting a preset previews it on the calendar (Apply is still required to commit, same as manual day selection); the matching preset is highlighted, and clears when a day is clicked manually afterward. Both the rail and summary are opt-in : omitting `presets` keeps the existing layout unchanged.
- **[`Combobox`](demo/docs/pages/combobox.mdx)**: new searchable option list built on `cmdk` (following the [`Command`](demo/docs/pages/command.mdx) component's inline-Popover pattern), opened from its own trigger button rather than Radix `Select`. Supports single selection (closes on pick), multi-selection with per-row checkboxes and a "Selected: N options" trigger summary (stays open while toggling), a per-option leading icon adornment, and `clearable`. Search matches each option's `label` via cmdk `keywords` while `value` stays the stable identifier.
- A global text-sizing scale: `--gsl-text-size-xs/sm/base/md/lg/xl` in `src/styles/theme/base.css`, mapped to Tailwind `text-xs…xl` utilities via `--text-*` in the `@theme` block. (Named `text-size`, not `font-size`, to avoid a `classify()` ordering collision in `scripts/generate-theme-tokens.mjs` where `font` matches before `size`.)
- Closed several gaps in the Tailwind `@theme` mapping (`src/styles/theme/tokens.css`): `--color-primary-light`, `--color-brand-gold` (the actual gold `--gsl-secondary`, kept separate from the existing `--color-secondary` → `surface-dark` mapping), `--color-text-muted`, `--color-border-strong`/`--color-border-subtle`, `--color-destructive-bg`, `--color-panel`, `--radius-xl`/`--radius-2xl`. A coverage-checklist comment at the bottom of `tokens.css` documents every global token that's intentionally not mapped (z-index tokens, overlay/shimmer) and why.
- **[Launchpad](demo/docs/pages/launchpad.mdx)**: new sibling to [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) : a constrained, low-config 9-app launcher (fixed 3×3 grid) with a built-in bordered "See all" button and a role switcher rendered via `children` (only a [`RoleSelect`](demo/docs/pages/role-select.mdx) element is accepted) below the grid, no manual `footer` composition needed. "See all" isn't a callback : it always opens a borderless `--gsl-radius-2xl` modal (50px padding, top-right close) showing every app in `apps` uncapped, in a 5-column 120px-icon grid : a scaled-up version of the same tile system. Both the popover and the modal title are a fixed "Launchpad" heading (`--gsl-font-header`, 600 weight); the trigger is a fixed round 9-dot icon with a hover tooltip reading "Open Launchpad" (also its accessible name) : none of these have a label/override prop. Loading state is spinner-only, no text. Both the popover panel and the modal's scrollable grid fade at the top/bottom edge (`mask-image`) instead of hard-clipping, and every app name reserves a fixed 2-line height so grid rows stay aligned regardless of name length. Icons render on a fixed palette of 9 brand gradients and 9 decorative overlay shapes (5% opacity) via `SystemLaunchpadIcon`/`LaunchpadIconTile` : `LaunchpadApp.icon` only type-checks as one of those two components, so a raw image URL, emoji, or arbitrary node can't opt an app out of the shared tile design. 50×50 icons, `--gsl-radius-base` corners. Fully independent from [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) (separate types, CSS classes, hook) : adopting it doesn't touch any existing [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) usage. Also exported: `LaunchpadItem`, `LaunchpadGridIcon`, `useLaunchpad`.
- **[ExportButton](demo/docs/pages/export-button.mdx)**: new button that exports tabular `data` to CSV, Excel (`.xlsx`), or a printable PDF report. Accepts all [`Button`](demo/docs/pages/button.mdx) props (renders `<Button>` as its trigger) plus `columns` (`header` + `accessor`), `title`, optional `filename`/`filtersDescription` (both folded into the generated filename), and `formats` to limit which options appear in the dropdown. [`Button`](demo/docs/pages/button.mdx) now forwards its ref so it can be used as a Radix Popover trigger. The underlying `exportToCsv`/`exportToXlsx`/`exportToPdf`/`formatFilenameTimestamp` functions (plus the `ExportMeta` type) are now exported from the package root too, for building a custom trigger instead of using [`ExportButton`](demo/docs/pages/export-button.mdx)'s styling.
- The PDF export's "Generated" timestamp now renders as `date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })` (e.g. `"Jul 13, 2026, 2:05 PM"`) instead of a hand-rolled `YYYY-MM-DD HH:MM` string. The filename timestamp (`formatFilenameTimestamp`) is unchanged : still `YYYY-MM-DD_HHmm`, kept filesystem-safe on purpose.
- **[Dropdown](demo/docs/pages/dropdown.mdx)**: `name` (plus `required`/`form`) prop : Dropdown now participates in native `<form>`/`FormData` submission on its own, backed by Radix's hidden bubble `<select>`. Inside `TableFilter`, pass `name="role"` directly instead of pairing a hand-written `<input type="hidden" name="role" value={roleValue} />` alongside it.
- **`TableContent`**: `onRowClick` prop : called with `(row, event)` on row click, in addition to (not instead of) selection toggling when `selectable` is set. Use it to wire up row-click behavior (e.g. opening a detail view) without hand-rolling an `onClick` per cell.
- **`TableContent`**: `bulkActions` prop (requires `selectable`) : surfaces bulk actions inside the row-actions menu (kebab click or right-click) as a "Bulk actions" section: always a Select all/Deselect all toggle, with the rest of the list appearing once one or more rows are selected. New `bulkActionsFooter` prop also renders the `TableBulkActions` bar at the bottom automatically, wired to the same `bulkActions`/`selectedIds`, instead of placing `<TableBulkActions>` yourself as a sibling. New `TableContentClassNames.actionsSectionLabel` key for the section label.
- **`TableFooter`**: `noBorder` prop removes the footer's top border : replaces hand-writing `className="clet-table__footer--no-border"` (which still works, but `noBorder` is now the documented way).

### Breaking

- **`AppItem.icon` (AppSwitcher) is now a closed set: `<SystemAppIcon>` or `<AppIconTile>` only.** Was `ReactNode | string` : a raw image URL, emoji, or arbitrary node is no longer accepted, even with `as any` bypassing the type it won't render (icons are inserted directly, no more string/URL handling in `AppSwitcherItem`). Every app icon renders on the shared 9-gradient / 9-overlay tile system by construction; there's no per-app opt-out. Replace `icon: "https://..."` with `icon: <SystemAppIcon name="App Name" />` (or `<AppIconTile name="...">` for a custom glyph).
- **`headerAction` is removed from [`ProfilePopover`](demo/docs/pages/profile-popover.mdx).** The popover header always shows a built-in light/dark theme toggle when a `ThemeProvider` is present in the tree, and nothing when it isn't : this is no longer a prop you can pass, override, or opt out of. `AppHeaderProfile` still accepts `headerAction` for source compatibility, but it's silently ignored : see its deprecation note below.
- **`TableContent`: the kebab actions column no longer renders when `selectable` is true but no `rowActions` are passed.** Previously that combination still rendered a kebab column containing only a Select/Deselect toggle; selection is already handled by the checkbox column, so the empty kebab column was removed. If you relied on that Select/Deselect entry, pass an explicit `rowActions` entry for it instead.

### Deprecated

- **[`AppSwitcher`](demo/docs/pages/app-switcher.mdx) is deprecated and no longer maintained.** Use [`Launchpad`](/docs/launchpad) for new work. [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) stays exported and won't be removed without its own breaking-change entry, but it receives no further features or design updates : [`Launchpad`](demo/docs/pages/launchpad.mdx) doesn't yet cover every [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) capability (flexible column count, an uncapped/differently-capped grid, a fully custom `footer`), so migrate only once it does, or if you don't need those.
- **`AppHeaderProfile` is deprecated in favor of [`ProfilePopover`](demo/docs/pages/profile-popover.mdx).** They're the same menu with two names and two prop surfaces; [`ProfilePopover`](demo/docs/pages/profile-popover.mdx) gained `user`/`variant` props that build the same compact avatar + name/role + chevron trigger `AppHeaderProfile` renders, alongside its existing `fullName`/`email`/`profilePhoto` mode. `AppHeaderProfile` stays exported as a thin wrapper and won't be removed without its own breaking-change entry, but it receives no further features : new code should use [`ProfilePopover`](demo/docs/pages/profile-popover.mdx) directly with an explicit `items` array instead of `onProfileClick`/`onSettingsClick`/`onHelpClick`. Its `headerAction` prop is still accepted for source compatibility but no longer has any effect (see above). See the [migration guide](demo/docs/pages/migration-v2.mdx) for the drop-in replacement.
- **[`CountrySelector`](demo/docs/pages/country-selector.mdx) is deprecated in favor of [`Combobox`](demo/docs/pages/combobox.mdx) (general country selection) or [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx)'s own built-in country picker (phone numbers).** It was already unused anywhere else in the library : a fully standalone implementation duplicating what [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx) builds inline. [`CountrySelector`](demo/docs/pages/country-selector.mdx) stays exported and won't be removed without its own breaking-change entry, but it receives no further features or design updates. See the [migration guide](demo/docs/pages/migration-v2.mdx) for the replacement pattern.
- **[`NetworkOperator`](demo/docs/pages/network-operator.mdx) is deprecated in favor of [`Combobox`](demo/docs/pages/combobox.mdx) (build an operator list with `options`).** It was already unused anywhere else in the library : a standalone dropdown duplicating what [`Combobox`](demo/docs/pages/combobox.mdx) covers generically. [`NetworkOperator`](demo/docs/pages/network-operator.mdx) stays exported and won't be removed without its own breaking-change entry, but it receives no further features or design updates. See the [migration guide](demo/docs/pages/migration-v2.mdx) for the replacement pattern.

### Changed

- **MCP (`get_component`/`get_tokens`/`get_rules`/etc.) now serves `--clet-*` exclusively for every color token** : docs prose, type source, example source, and rule bodies are rewritten at index-build time (`mcp/src/indexer.ts`) so an agent reading through the MCP never encounters the legacy `--gsl-*` spelling for a color token; non-color tokens (radius/shadow/font/etc.) are unaffected. This also fixed a real data bug: `get_tokens` was previously showing the *literal* declared value of `--gsl-<name>` for color tokens : since that's now `var(--clet-<name>))`, agents were seeing a self-referential string instead of the real color; the indexer now resolves and serves the actual `--clet-<name>` value. The human docs site (rendered directly from the same `.mdx` source, not through this index) is unaffected and still explains both names. Also synced a duplicate `classify()`-style helper in `mcp/src/indexer.ts` that had drifted from `scripts/generate-theme-tokens.mjs` (missing the `secondary` fix from the surrounding token work).
- **Every color token now has a `--clet-*` alias alongside its `--gsl-*` name**, both resolving to the identical value (`--gsl-<name>` is now defined as `var(--clet-<name>)`, not a literal value : existing `--gsl-*` overrides keep working unchanged). Covers all 46 color-classified tokens, global and component-scoped (e.g. `--clet-primary`, `--clet-notice-accent`, `--clet-sidebar-bg`). `--clet-*` is the new preferred name in docs/examples going forward. (Superseded below: the follow-up backward-compatibility sweep extended this `--clet-*` declaration to every token, non-color included : see the `.gsl-*`/`--gsl-*`/`gslTheme()` rename entry.) Also fixed a `classify()` gap in `scripts/generate-theme-tokens.mjs` where `--gsl-secondary` (the gold brand token) wasn't recognized as a color (the regex checked for `primary` but not `secondary`), so it was previously mistyped as a generic string in `gslTheme()` instead of a proper color value.
- **Rebranded to "Clet"**: "Ghana School of Law" references in prose (package description, README, `getting-started.mdx`) now read "Clet". Docs site header, README title, AGENTS.md title, and the component-authoring cursor rule title also updated. The `@rfdtech/components` package name and the MCP server id (`gsl-components-docs`) are unchanged.
- **Every `.gsl-*` CSS class, `--gsl-*` custom property, `data-gsl-theme` attribute, `.gsl-theme` root class, and the `gslTheme()` theming API is renamed to its `.clet-*`/`--clet-*`/`data-clet-theme`/`.clet-theme`/`cletTheme()` counterpart : but every old name keeps working, unchanged, with no migration required.** Confirmed by test (`npm test`), typecheck, `lint:css`, and `build` all passing after the rename, plus a direct render assertion that a component carries both classes and `ThemeProvider` sets both attributes on the same element. The compatibility mechanism, layer by layer:
  - **Classes**: every rendered element now carries both classes (e.g. `class="clet-sidebar gsl-sidebar"`) : old `.gsl-*` selectors in your own CSS keep matching without any change.
  - **CSS custom properties**: every internal `var(--clet-<name>)` read is now `var(--gsl-<name>, var(--clet-<name>))` : overriding either `--gsl-<name>` or `--clet-<name>` (globally or per-component) works identically; `--gsl-<name>` wins if both are set.
  - **Theme attribute/root class**: `ThemeProvider` sets both `data-clet-theme` and `data-gsl-theme` on `<html>` and its wrapper `<div>`, and the wrapper carries both `clet-theme` and `gsl-theme` classes : `light.css`/`dark.css`/`base.css` selectors match either spelling.
  - **JS API**: `gslTheme()` is now an alias of `cletTheme()` (same function, same behavior). Legacy type names (`GslTheme`, `GslThemeConfig`, `GslComponentThemeConfig`, `GslComponentThemeOverrides`, `ResolvedGslTheme`, `GslColorValue`, `GslComponentTokenMap`, `GslGlobalTokens`, `GslLengthValue`, `GslOpacityValue`, `GslShadowValue`, `GslStringValue`, `GslZIndexValue`) are re-exported as aliases of their `Clet*` equivalents.
  - `clet-*` is the preferred spelling in new docs, examples, and internal source going forward; `gsl-*` is a permanent compatibility alias, not a deprecated one : it isn't scheduled for removal.
- **Default brand color**: `--gsl-primary` (light theme) changed from `#051b2c` to `#083755`. `--gsl-focus` and every component that reads `--gsl-primary` pick up the new value automatically; dark-theme `--gsl-primary` (`#4a7fa8`) and the static Launchpad brand-gradient palette are unaffected.
- **`--gsl-page-bg`** (light theme) changed from `#fff` to `#fafafa`. **[`AppLayout`](demo/docs/pages/app-layout.mdx)**'s `"stacked"` variant content area now explicitly reads `--gsl-page-bg` instead of `transparent` (so it reads flush with the page instead of showing whatever's behind it); **[`MetricCard`](demo/docs/pages/metric-card.mdx)**'s `"outline"` variant now uses `--gsl-page-bg` instead of `transparent` for the same reason : both previously relied on transparency inheriting an ambient background rather than an explicit token, which broke down whenever they weren't sitting directly on the page (e.g. an outline [`MetricCard`](demo/docs/pages/metric-card.mdx) inside [`AppLayout`](demo/docs/pages/app-layout.mdx)'s `"default"` panel would show through as the panel's gray, not the page's tone).
- **[`DateSelector`](demo/docs/pages/date-selector.mdx) / [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) / [`Popup`](demo/docs/pages/popup.mdx)**: hardcoded font sizes (`14px`/`13px`/`12px`) replaced with the new `--gsl-text-size-*` scale, and hardcoded trigger/calendar/popup dimensions (heights, padding, min-widths) promoted to component-scoped `--gsl-*` tokens : no visual change, but every size is now overridable via `gslTheme()`.
- **AppSwitcher / AppIconTile**: tile icons are now 40×40 (was 32px) with no explicit grid gap (spacing comes from each item's own 8px padding), and generated tile skins (`SystemAppIcon`/`AppIconTile`) switched from a procedural HSL gradient + drawn pattern to a fixed palette of 9 brand gradients and 9 decorative overlay shapes, each independently hashed from `name` (same name always renders the same tile; gradient and overlay vary independently). The `footer` slot now lays out as a stretched flex column, and the panel scrolls (`max-height` + `overflow-y: auto`) : enables composing a bordered "See all" `<Button>` and a `<RoleSelect>` stacked below the grid.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: removed the divider between `items` and `children` (e.g. a [`RoleSelect`](demo/docs/pages/role-select.mdx)) : they now render flush together in one content block. Dividers still separate the header from that block, and that block from **Sign Out**.
- `ProfilePopoverItem` and `AppUser` are now exported from the package root (previously `AppUser` lived under `AppHeaderProfileProps` and `ProfilePopoverItem` wasn't exported at all).
- **`AppHeaderBranding`**: `title` now renders in the heading font at `20px` (new `--gsl-branding-title-font` token, `--gsl-branding-title-size` default raised from `14px`) instead of inheriting the block's font. Everything else in the branding block : the `subtitle` included : now defaults to the body font (`--gsl-branding-font` default changed from `--gsl-font-header` to `--gsl-font-body`); the old `"plain"`-variant-only body-font override was removed since it's now the default everywhere.

### Fixed

- **[`Button`](demo/docs/pages/button.mdx)**: `variant="secondary"` now actually has a transparent background (only a `--gsl-border` outline, filling with `--gsl-hover` on hover) : it had no dedicated base rule and was silently inheriting the root `.gsl-button` rule's opaque `var(--gsl-bg)` background, making it look filled instead of outlined like `ghost`/`destructive`.
- **[`Sidebar`](demo/docs/pages/sidebar.mdx)**: the default (non-`"plain"`) desktop card panel now genuinely uses its own `--gsl-sidebar-bg` token : previously that token was referenced (with a fallback) in CSS but never actually declared anywhere, so it wasn't overridable via `gslTheme()` and didn't appear in `get_tokens("sidebar")`, even though the docs already listed it. Visual default is unchanged (`var(--gsl-panel-bg, var(--gsl-surface-subtle))`), but it's now a real, themeable token.
- **[`UploadField`](demo/docs/pages/upload-field.mdx)**: removing a file in `multiple` mode now removes only that file from the array; previously the remove button on any card cleared the entire selection back to `null`.
- **TableContent**: right-clicking a row to open its `rowActions` menu now opens the menu at the exact cursor position instead of snapping it to the kebab column at the end of the row. Opening via the kebab button itself is unchanged : still anchored to, and right-aligned under, that button. Right-clicking the same row again while its menu is already open now closes it, instead of re-opening at the new cursor position.
- **TableContent**: the empty state (no `data`, no custom `children` override) now keeps the column header row visible above the "No results" message, instead of replacing the whole table with just the empty-state div. Matches the loading skeleton, which already kept the header.
- **TableFilter**: `variant="spread"` fields (e.g. [`Dropdown`](demo/docs/pages/dropdown.mdx)) now actually lay out side by side in a row. Each field previously inherited `width: 100%` from its stacked/popover styling, which : as a flex-row child : made it claim the entire row and force every other field onto its own line. The fix's own field-width override no longer forces a size onto Radix's visually-hidden bubble `<select>` (rendered when a field uses [`Dropdown`](demo/docs/pages/dropdown.mdx)'s `name` prop).
- **[Table](demo/docs/pages/table.mdx)**: the header toolbar (`TableSearch`/`TableFilter`/`TableActions`), both `TableFilter` variants, `TablePagination`, and the bulk-actions bar now stack and wrap at `768px` and below instead of overflowing or clipping : matches the breakpoint [`Sidebar`](demo/docs/pages/sidebar.mdx) already uses for its mobile drawer.
- **[AppHeader](demo/docs/pages/app-header.mdx)**: the notification bell (`AppHeaderNotifications`) and any other button built on `.gsl-app-header__notif-btn` (e.g. a docs-link icon button in `AppHeaderActions`) now keep `flex-shrink: 0`, so they stay a fixed 36px circle instead of getting squeezed narrower than tall when the header runs out of room.

## [2.0.0] - 2026-07-11

### Breaking

- **AppHeaderProfile**: `variant` no longer accepts `"basic"` : only `"full"` and `"avatar"` remain. `children` type narrowed from `ReactNode` to a single [`RoleSelect`](demo/docs/pages/role-select.mdx) element, matching [`ProfilePopover`](demo/docs/pages/profile-popover.mdx)'s `children` slot.
- Default brand tokens changed: `--gsl-primary`/`--gsl-primary-light` moved from red (`#dc2626` / `#ef4444`) to navy (`#051b2c` / `#4a7fa8`), and a new `--gsl-secondary` (gold `#c8a24b`) token was added and is now the default `SidebarLink` active-link color. Apps that don't set their own `--gsl-*` overrides will see the new navy/gold branding instead of the old red.
- Default typography changed: new `--gsl-font-header` (Roboto Serif) and `--gsl-font-body` (Lato) tokens, loaded via new `@fontsource/lato`/`@fontsource/roboto-serif` dependencies, now back nearly every component's heading/body text (each component defines its own `--gsl-<component>-font`/`-title-font`/`-value-font` variable defaulting to one of the two). Previously every component inherited the single system-font stack (`--gsl-font`). Apps that don't override these tokens will see the new typefaces everywhere; the CSS bundle also grows by the bundled font files.
- **[AppSwitcher](demo/docs/pages/app-switcher.mdx)**: new `maxItems` prop defaults to `6` : grids that previously rendered every app now silently truncate past the 6th unless `maxItems` is passed explicitly (e.g. `maxItems={apps.length}`).

### Added

- **[Stepper](demo/docs/pages/stepper.mdx)**: horizontal step indicator for multi-step flows. [`Stepper`](demo/docs/pages/stepper.mdx) holds the active step value and derives each `Step`'s `complete` / `active` / `upcoming` state. Each `Step` renders a numbered circle that flips to an animated check when done and a connector line that fills between completed steps; `StepLabel` supplies the step's text. Optional `clickable` mode turns steps into buttons firing `onValueChange`, with per-step `disabled`. All colors resolve from existing `--gsl-*` tokens through overridable internal variables (`--gsl-stepper-accent` defaults to `--gsl-primary`, plus `--gsl-stepper-marker-size`, `--gsl-stepper-track`, etc.), and animations respect `prefers-reduced-motion`. Also available as `Stepper.Step`, `Stepper.StepLabel` for compound-style imports.
- Sidebar: `SidebarGroup` `collapsible` prop : the first `SidebarGroupLabel` child becomes a button toggle. The label keeps the same visual styling as the static `<p>` (same font, size, color, padding); clicking it fades the content open/closed while reserving the group's space in the layout. Supports uncontrolled (`defaultExpanded`) and controlled (`expanded` + `onExpandedChange`) state. Content has `inert` + `visibility: hidden` when folded, and the transition respects `prefers-reduced-motion`. New `SidebarGroupClassNames` keys: `groupToggle`, `groupContent`.
- **[ProfilePopover](demo/docs/pages/profile-popover.mdx)**: new user-menu popover : avatar/name/email trigger and header, `items` rows (`icon`, `label`, `onClick`, `danger`), `onSignOut`, `headerAction` slot (e.g. a theme toggle), a `loading` skeleton state with `loadingLabel`, and a `children` slot that only accepts a [`RoleSelect`](demo/docs/pages/role-select.mdx). `AppHeaderProfile` is now built on top of it.
- **[RoleSelect](demo/docs/pages/role-select.mdx)**: dropdown for switching between roles : confirms via a "Confirm Role Switch" dialog by default (skip with `noConfirm`), radio-style selected state, per-role `icon`/`disabled`. Composes into [`ProfilePopover`](demo/docs/pages/profile-popover.mdx) via its `children` slot.
- `gslTheme()` runtime theme API (`src/components/theme/gslTheme.ts`) : pass camelCase `--gsl-*` token overrides per light/dark mode, globally and/or per component; injects a `<style>` tag matched to the library's own selector specificity so overrides win by source order. Backed by a generated typed token surface (`src/generated/components.theme.ts`) built by the new `scripts/generate-theme-tokens.mjs` (`npm run generate:tokens`), which scans `--gsl-*` custom property definitions across `src/styles/theme` and every component's CSS.
- MCP docs server + `rfdui` CLI (`mcp/`) : ships inside `@rfdtech/components`'s `dist/mcp` and exposes `list_components`, `search_components`, `get_component`, `get_component_examples`, `get_component_types`, `get_rules`, `search_rules`, `get_tokens`, and `search_docs` tools generated from the existing MDX docs, `src/types/*.ts`, and new `demo/docs/rules/*.md` design-rule files, so AI coding agents can look up real component usage instead of guessing.
- MetricCard: `loading` prop : shimmering skeleton placeholders for icon/label/value/trend/description, with `loadingLabel` for the announced status text.
- SidebarLink: `loading` prop : shimmering skeleton placeholder for icon/label, with `loadingLabel` for the announced status text.
- TableFilter: `variant="spread"` : removes the popover and lays filter fields out inline as a flex row with a consistent gap, with just a "clear" action (fields auto-apply as soon as their value changes : no Apply button). Same `onApply`/`onReset` and URL behavior as the default `"popover"` variant otherwise.
- **AppHeaderNotificationItem**: new notification row component : unread dot (or a subtle read background), message `text`, and `time` string. Becomes keyboard-focusable (Enter/Space) only when `onClick` is passed. Replaces hand-rolled `.gsl-notif-popover__*` divs as the documented way to render `AppHeaderNotifications` children.
- AppSwitcher: `maxItems` prop to cap the visible app grid, and a `children` slot rendered below the grid (e.g. a "manage apps" link).
- Avatar: `background` and `backgroundVar` props to override the initials gradient with a solid color or CSS variable (falls back to the existing gradient).

### Changed

- AppHeaderProfile: rebuilt on top of [`ProfilePopover`](demo/docs/pages/profile-popover.mdx) : adds `headerAction`, `loading`/`loadingLabel`, and `onProfileClick`/`onSettingsClick`/`onHelpClick`/`onSignOut` props with a default "My Profile" / "Account Settings" / "Help & Support" menu.

## [1.22.0] - 2026-07-07

### Added

- **[Timeline](demo/docs/pages/timeline.mdx)**: composable vertical timeline with [`Timeline`](demo/docs/pages/timeline.mdx) + `TimelineItem` primitives. Four status variants (`complete`, `current`, `warning`, `error`), optional icon override in the dot, staggered connector draw and dot pop-in animations, and part-level `classNames`. Render any markup as the content column. Connector animations respect `prefers-reduced-motion`.
- **[RouterAdapter](demo/docs/pages/router-adapter.mdx)**: framework-agnostic router abstraction that replaces direct `react-router-dom` imports across 7 hooks and components. Library now ships two entry points:
  - `@rfdtech/components` : default, backward compatible (react-router-dom)
  - `@rfdtech/components/next` : Next.js App Router support via `<RouterAdapterProvider>`
- New exports: `RouterAdapterProvider`, `setRouterAdapter`, `getRouterAdapter`, `useNextRouterAdapter`
- RouterAdapter: SidebarLink, AppLayoutInner, table hooks (useTableFilter, useTablePagination, useTableState), TableSearch, TableFilter, and TablePagination no longer import react-router-dom directly : they consume the adapter from context, making them portable to other routers
- TableContent: `emptyIcon` and `emptyText` props for a customizable empty state when `data` is empty; renders in both regular and virtualized paths
- TableContent: default empty icon (Inbox) shown when no `emptyIcon` is provided
- Table: `classNames` API added to TableContent, TableHeader, TableFooter, TableSearch, TableFilter, TableActions, and TablePagination for deep inner styling
- Tabs: `pill` variant with connected pill-style triggers and underline indicator

- Theme: Tailwind v4 `@theme` tokens integration : all `--gsl-*` design tokens are registered as Tailwind utility classes for consumers using Tailwind v4; dark mode selectors now support `.dark` and `.light` class-based toggling alongside `data-gsl-theme`
- ProgressModal: non-dismissable processing overlay with Lottie animation and determinate progress bar
- BulkImportModal: chunked processing for datasets over 1000 rows : file parsing, row mapping, and validation run in 1000-row batches with a progress overlay to prevent main-thread freezes
- BulkImportModal: CSV files stream-parsed in chunks for smooth progress; XLSX files parse in one shot with chunked normalize afterward
- BulkImportModal: incremental validation : editing a cell in step 4 only re-validates that row instead of the entire dataset
- BulkImportModal: loading state replaces step content during chunked processing : step title, Lottie animation, progress bar, and row counter (e.g. "5,000 / 50,000 rows parsed")
- BulkImportModal: tested against 1M row CSV files
- New exports: `mapDataRows`, `normalizeRows`, `filterEmptyRows`, `isCsv`, `parseCsvText`, `validateBatch`

### Changed

- BulkImportModal: chunk sizes, max file size, and accepted extensions consolidated into shared `constants.ts` : all files now import from the single source of truth; each processing phase (parse, remap, initial validation, background validation) uses its own named constant
- BulkImportModal: SelectHeaderRowStep now shows only the first 20 rows for header selection
- BulkImportModal: ValidateDataStep overscan increased to 10 rows for smoother virtual scrolling
- Deps: added `lottie-react` for Lottie animation rendering

### Fixed

- BulkImportModal: ValidateDataStep now correctly imports `BACKGROUND_VALIDATION_CHUNK_SIZE` : was `undefined` at runtime, silently falling back to `DEFAULT_CHUNK_SIZE`
- Modal: confirm dialog overlay portaled to document.body : escapes transform containing block, covers full viewport
- Modal: discard button uses DialogPrimitive.Close : no longer requires consumers to pass onOpenChange to ModalContent
- Modal: consumer onInteractOutside and onEscapeKeyDown handlers no longer override internal preventClose confirm flow
- Modal: added pointer-events: auto to confirm elements to prevent Radix body-level pointer-events: none from disabling them
- Modal: removed stray debugger statement
- Tooltip: rebuilt on Radix Popover primitive : content renders in portal, escaping overflow:hidden clipping from parent containers; Radix handles collision detection and viewport boundary awareness
- BulkImportModal: loading state replaces step content inline instead of separate ProgressModal or portaled overlay

### Removed

- Modal: onOpenChange prop removed from ModalContentProps

## [1.20.0] - 2026-06-28

### Added

- Table: `rowActions` prop : per-row kebab popover rendered internally by `TableContent`. Actions accept `variant` (`"default"` | `"destructive"`), `condition` filter per row, and `onClick` receives the row object. Popover opens on both kebab click and row right-click.
- Table: Select/Deselect as first item in the row actions popover when `selectable` is true
- Table: `TableRowAction<T>` type for row-level popover actions

### Changed

- Table: selection is now fully controlled via `selectedIds` prop (renamed from `defaultSelectedIds`). Pass alongside `onSelectionChange` : both `TableContent` and `TableBulkActions` read from the same source
- Table: `rowKey` now optional : falls back to row index when not provided
- Table: checkbox column always rendered (collapsed to 0 width when empty, slides open on first selection)
- Table: removed indeterminate visual from select-all checkbox; partial selection shows unchecked, clicking selects all

### Fixed

- Table: internal selection state never updated : `handleToggleRow`/`handleSelectAll` now properly call `setSelectedIds` via controlled `selectedIds` prop
- Table: `handleSelectAll` checked type widened to accept Radix `boolean` (removed `"indeterminate"` case)
- Table: `onClear` on `TableBulkActions` now properly resets internal selection via controlled `selectedIds` sync
- Table: checkbox column animation : added `min-width` to transition for smooth entry

### Removed

- Table: `TableContentInnerProps` : merged into public `TableContentProps`
- Table: internal selection `useState` : now fully controlled via `selectedIds` prop
- Docs: removed hallucinated `rowActions`, `bulkActions`, `onRowClick`, `onRowContextMenu` props from TableContent
- Docs: removed hallucinated right-click context menu section and `TableRowAction` type (previously listed but never existed)

## [1.19.0] - 2026-06-26

### Added

- Table: right-click context menu on rows with built-in Select action and custom `rowActions` prop
- Table: bulk action support in right-click popover via `bulkActions` prop (shown when multiple rows selected)
- Table: hidden select column : checkbox column appears only after first row selection
- Table: `onRowClick` for left-click, `onRowContextMenu` for custom right-click handling
- Table: `TableRowAction` type for context menu actions
- Dropdown: rebuilt on Radix Popover (fixes modal + dropdown interaction bug where clicking outside the dropdown inside a modal closed the modal)
- Command: clear button (XCircle) in input bar when text is entered, matching TableSearch pattern

### Changed

- Table: hover/selected row states via CSS classes (`gsl-table__row--selected`, `gsl-table__row--context-open`)
- Table: row height uses `var(--gsl-table-row-height, 44px)` token
- Popover: border-radius uses `var(--gsl-radius-base)` instead of `var(--gsl-radius-xl)`

### Fixed

- Dropdown: clicking outside the dropdown popover inside a Modal no longer closes the Modal : switched from Radix Select to Radix Popover

## [1.18.1] - 2026-06-22

### Fixed

- **[AppLayout](demo/docs/pages/app-layout.mdx)**: tests now wrap renders in `MemoryRouter` to fix `useSearchParams` is not defined error
- **[Command](demo/docs/pages/command.mdx)**: test queries use `document.querySelector` with cmdk `data-value` attribute instead of `value` attribute
- **Lint**: removed unused imports across 15+ files; replaced `as any` casts with proper TypeScript types across all source files

### Changed

- **[DateRangeSelector](demo/docs/pages/date-range-selector.mdx)**: wrapped `range` computation in `useMemo` to prevent unstable reference
- **[Table](demo/docs/pages/table.mdx)**: wrapped `columns` and `data` in `useMemo` to avoid new‑array‑on‑every‑render
- **[Sortable](demo/docs/pages/sortable.mdx)**: wrapped `style` object in `useMemo`
- **useTableState**: wrapped `sort` computation in `useMemo`
- **useBulkImportFlow**: removed unnecessary dependencies from `canGoNext` dependency array

## [1.18.0] - 2026-06-21

### Breaking

- **[AppLayout](demo/docs/pages/app-layout.mdx)**: Now wraps `SidebarProvider` and `BreadcrumbProvider` internally. Consumers no longer need to add these providers. Removed `AppBreadcrumb` slot component. Breadcrumbs are context driven, call `useBreadcrumbs()` from any page to set them.
- **[Card](demo/docs/pages/card.mdx)**: Removed `header` prop and `CardClassNames`. Use `CardHeader`, `CardTitle`, and `CardActions` sub-components instead.

### Added

- `BreadcrumbProvider`, `useBreadcrumbs`, `useBreadcrumbContext`, `BreadcrumbEntry` exports
- `CardHeader`, `CardTitle`, `CardActions` sub-components
- `useConfirmBeforeUnload` hook for browser `beforeunload` confirmation
- BulkImportModal: browser confirmation prompt when a file has been uploaded but not confirmed
- BulkImportModal: reset discarded rows button on validate data page

### Changed

- **ValidateDataStep**: replaced `<Table />` dependency with an internal virtualized table using `@tanstack/react-virtual`. Error counts correctly exclude discarded rows.
- Minor CSS improvements across sidebar, button, modal, field, and table components

## [1.17.0] - 2026-06-20

### Added

- ModalContent `onOpenChange` prop for direct close handler passing
- BulkImportModal `defaultState` prop (`BulkImportFlowDefaultState`) for flow state preservation across open/close cycles
- BulkImportModal flow state types exported
- AppHeader: simplified wrapper with `as` prop for semantic flexibility
- AppLayout: className and extra props passthrough on layout wrappers
- SelectHeaderRowStep: responsive single-column header row selection with radio buttons on mobile
- Table: `TableHeaderCell` with `sortable`, `sortDirection`, `onSort` and sort icon; sticky `TableHeader`

### Changed

- ModalContent: removed nested AlertDialog for close-confirmation (all alert() debug calls cleaned out)
- UploadField: action button uses `<Button variant="primary">` instead of raw `<button>`
- BulkImportModal stepper: nav-based step indicator with clickable completed steps; footer/body use ModalFooter/ModalBody
- UploadField: action button height aligned with Button component sizing (36px → 40px)

### Fixed

- ModalContent: no nested Radix Dialog (caused focus-trap / z-index conflicts)
- BulkImportModal CSS lint: padding shorthand, rgba → rgb modern notation, ::last-child → :last-child
- ValidateDataStep memoization
- Modal test: close-button test updated

## [1.16.1] - 2026-06-19

### Added

- SidebarLink `to` prop: renders as react-router `<Link>` for client-side navigation

### Fixed

- **Peer dependency externalization** : `react-router-dom` and `lucide-react` were bundled inside the library, causing `useLocation()` crash when consuming app ran its own `BrowserRouter`. Both are now externalized from the build and declared as peer dependencies, so the library and app share a single copy from the consumer's node_modules.
- Tooltip arrow borders now face the correct direction per placement (top, bottom, left, right)

### Changed

- Moved `lucide-react` from `dependencies` to `peerDependencies` (consumer likely has it installed)

## [1.16.0] - 2026-06-19

### Added

- Tooltip component with top/right/bottom/left positioning, arrow indicator, and pure-CSS hover reveal
- SidebarLink tooltip on collapsed rail: shows label text on hover via Tooltip
- Modal size variants (`sm`, `md`, `lg`, `xl`, `2xl`) with independently customizable `--gsl-modal-max-width-*` tokens
- Modal `preventClose` prop: intercepts X, overlay click, and Escape; shows confirmation dialog via AlertDialog
- Modal centered layout with popover-style border and shadow
- AppBreadcrumb slot for breadcrumbs in AppLayout
- Avatar component with initials/name display and configurable size
- SidebarBadge now uses primary color tokens with overridable CSS variables

### Changed

- BreadcrumbLink: calls preventDefault on click for SPA safety, preserves consumer onClick
- BulkImportModal exit confirm: uses Button component instead of raw elements (fixes Cancel dismissal)
- Modal, Popover, App-switcher, Command dialog, Dropdown: unified border-radius to `--gsl-radius-xl` and box-shadow to `--gsl-shadow-md`
- AppLayout: passes className and extra props through to all layout wrappers
- AppHeader: simplified to passthrough container
- AppSidebar/AppBody: simplified to passthrough, layout classes moved to AppLayout wrappers
- Theme: adds --gsl-z-header token and body background

### Fixed

- Command inline popover: removed Portal wrapper so popover renders in-flow; adds pointer-events: none when closed to prevent blocking clicks

## [1.15.2] - 2026-06-19

### Added

- ThemeProvider `storageKey` prop: persists theme to localStorage across sessions

## [1.15.1] - 2026-06-19

### Changed

- Command: inline list now renders via Radix Popover portal, escaping all parent stacking contexts; z-index and positioning handled by Popover instead of absolute CSS

### Fixed

- Malformed CSS in table checkbox-cell and network-operator rules causing PostCSS "Unknown word" errors in consuming projects

### Added

- stylelint with `lint:css` / `lint:css:fix` scripts; wired into `prepublishOnly` to catch CSS syntax errors before publish

## [1.14.0] - 2026-06-18

### Changed

- CommandDialog overlay now fades in/out with animation, matching Dialog and Modal component patterns

## [1.13.2] - 2026-06-18

### Changed

- Toast: restyled with popover background, border, and shadow; action button uses Button secondary sm classes; close button is transparent ghost; title text matches semantic variant color; border-radius xl; glass background with backdrop blur

## [1.13.1] - 2026-06-18

### Added

- [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx) Zod validation form example with success/failure dialog
- [`UploadField`](demo/docs/pages/upload-field.mdx) Zod validation form example with file type, min/max size, and name length checks

### Changed

- CommandDialog: border radius changed from xl to base; inline Command input uses xl
- CommandDialog input wrapper: focus outline now follows border radius
- UploadField Zod validation made stricter with minimum file size and filename length checks

### Cleanups

- Shortened all MDX page meta descriptions to 3--5 words for compact docs search results

### Fixes

- UploadField Zod form example: dialog styling matches PhoneNumberInput form pattern

## [1.13.0] - 2026-06-18

### Added

- [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) year/month dropdown selectors for quick navigation
- [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) Apply/Cancel confirmation buttons (pending range committed on Apply)
- [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) side-by-side two-month calendar layout
- `DateRangeSelectorClassNames` keys: `calendarFooter`, `applyButton`, `cancelButton`

### Changed

- [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) months/selects use project [`Dropdown`](demo/docs/pages/dropdown.mdx) component
- [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) navigation and footer buttons use project [`Button`](demo/docs/pages/button.mdx) component
- `--gsl-z-select` bumped from 1200 to 1400 for correct stacking inside popovers

## [1.12.0] - 2026-06-18

### Fixed

- TypeScript strict errors in `CodeFigure`, `PopoverExample`, `SidebarExample`, `SortableExample`, and `DateRangeSelector.test`
- Export `DateRangeValue` type from [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) component module
- `onReorder` callback type compatibility in [`Sortable`](demo/docs/pages/sortable.mdx) example
- Union type destructuring for optional `destructive` and `badge` props in docs examples

### Changed

- Replace native inputs with internal `Input` component across [`Table`](demo/docs/pages/table.mdx), `ValidateDataStep`, `ThemeToggle`
- Rename `--gsl-rounded-base` token back to `--gsl-radius-base`
- Date pickers use `--gsl-z-dropdown` token instead of dedicated `--gsl-z-datepicker`
- Refactor [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) and [`UploadField`](demo/docs/pages/upload-field.mdx) design
- Add uncontrolled/RHF tests for all input components

## [1.11.0] - 2026-06-18

### Added

- UploadField docs: Zod file validation section with `z.instanceof(File)`, `.refine()` for type/size, and multi-file array example

## [1.10.0] - 2026-06-18

## [1.9.0] - 2026-06-17

### Added

- [`AppHeader`](demo/docs/pages/app-header.mdx) compound primitives ([`AppHeader`](demo/docs/pages/app-header.mdx), `AppHeaderActions`, [`AppHeaderSearch`](demo/docs/pages/app-header.mdx), `AppHeaderNotifications`, `AppHeaderProfile`)
- [`AppLayout`](demo/docs/pages/app-layout.mdx), `AppSidebar`, `AppBody` layout container with auto-positioning by `componentId`
- [`Table`](demo/docs/pages/table.mdx) compound primitives ([`Table`](demo/docs/pages/table.mdx), `TableHeader`, `TableSearch`, `TableFilter`, `TableContent`, `TableFooter`, `TablePagination`) with URL-driven state; `paramPrefix` required; pagination shows "Showing {start} to {select} of {total}"
- [`CountrySelector`](demo/docs/pages/country-selector.mdx), [`DateSelector`](demo/docs/pages/date-selector.mdx), [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx), [`MetricCard`](demo/docs/pages/metric-card.mdx), [`NetworkOperator`](demo/docs/pages/network-operator.mdx), [`OtpInput`](demo/docs/pages/otp-input.mdx), [`PhoneNumberInput`](demo/docs/pages/phone-number-input.mdx), [`UploadField`](demo/docs/pages/upload-field.mdx) input components
- [`Card`](demo/docs/pages/card.mdx) surface wrapper (`header`, `body`, `--gsl-surface-card`, `--gsl-card-padding`)
- `SidebarBrand` sub-component for collapsed-aware brand area
- `useTablePagination`, `useTableState`, `useTableFilter`, `useDebounce` hooks
- `DocsLayout` for documentation pages
- `countries` utility : country list with name, flag emoji, dial code, ISO code
- CSS tokens `--gsl-surface-dark`, `--gsl-surface-card`, `--gsl-rounded-base`
- Documentation pages for all new components with interactive examples

### Changed

- Sidebar uses `--gsl-radius-2xl` and `--gsl-surface-dark` for active states; scrollbar hidden; scroll hint internalized
- CommandGroup loading replaced with skeleton rows
- `--gsl-radius` renamed to `--gsl-rounded-base`
- Added `invalid` prop and `aria-invalid` to [`Dropdown`](demo/docs/pages/dropdown.mdx)
- `DemoLayout` and demo pages refactored for new components
- [`DateRangeSelector`](demo/docs/pages/date-range-selector.mdx) refactored to single-trigger display with two-click range selection; start always kept before end (auto-swap); self-contained CSS; simplified `placeholder` prop from `{ start, end }` object to `string`

## [1.8.0] - 2026-06-15

### Added

- `Field` compound primitives (`Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldControl`) for accessible label, helper, and error wiring
- `Input` and `Textarea` forwardRef controls styled for GSL forms
- [`Form`](demo/docs/pages/form.mdx), [`FormField`](demo/docs/pages/form-field.mdx), and `useFormField` adapters for optional `react-hook-form` integration (peer dependency)
- Form documentation page at `/docs/form` for `Field`, `Input`, and `Textarea` primitives
- FormField documentation page at `/docs/form-field` for [`Form`](demo/docs/pages/form.mdx), [`FormField`](demo/docs/pages/form-field.mdx), `useFormField`, and Zod validation
- `zod` and `@hookform/resolvers` documented as optional peer dependencies for schema validation
- `ToastOptions.icon` for optional leading icons with variant-tinted styling
- [`Draggable`](demo/docs/pages/draggable.mdx) compound primitives ([`Draggable`](demo/docs/pages/draggable.mdx), `DraggableHandle`) and `useDraggable` hook for repositioning panels within parent, window, or custom bounds
- Draggable documentation page at `/docs/draggable` with props and exported types
- [`Sortable`](demo/docs/pages/sortable.mdx) compound primitives ([`Sortable`](demo/docs/pages/sortable.mdx), `SortableList`, `SortableItem`, `SortableHandle`) and `reorderItems` helper for list reordering via `@dnd-kit`
- Sortable documentation page at `/docs/sortable` with props and exported types
- [`Toast`](demo/docs/pages/toast.mdx) primitives (`ToastProvider`, `Toaster`) and `useToast` hook for imperative notifications
- Toast documentation page at `/docs/toast` with props and exported types

### Changed

- Form docs split into `/docs/form` (Field, Input, Textarea) and `/docs/form-field` (Form, FormField, useFormField, Zod)
- Dialog, Modal, BulkImportModal, and CommandDialog doc examples and README snippets now use `useDialogSearchParam` / `useModalSearchParam` for URL-driven open state
- Toast rebuilt on [Sonner](https://sonner.emilkowal.ski/) : `ToastProvider`, `Toaster`, and `useToast()` remain the public API; internal queue and styling now delegate to Sonner with GSL `unstyled` class names
- `useToast().toasts` is deprecated and always returns `[]` (Sonner does not expose its queue)
- Docs code examples use increased spacing between fenced blocks and inside highlighted code panels

### Removed

- Toast compound Radix parts: [`Toast`](demo/docs/pages/toast.mdx), `ToastTitle`, `ToastDescription`, `ToastAction`, `ToastClose`, `ToastViewport`, `ToastIcon`
- Toast reducer utilities: `toastReducer`, `createToastRecord`, `enforceToastLimit`, `TOAST_REMOVE_DELAY`, `createToastId`
- `ToastProvider` props `swipeDirection` and `label` (not supported by Sonner)

## [1.7.0] - 2026-06-15

### Added

- [`Sidebar`](demo/docs/pages/sidebar.mdx) compound primitives (`SidebarProvider`, [`Sidebar`](demo/docs/pages/sidebar.mdx), `SidebarTrigger`, `SidebarOverlay`, nav parts) with mobile offcanvas drawer
- `SidebarCollapse` desktop collapse toggle and `SidebarLink` `icon` prop for icon + label rows
- `SidebarBadge` trailing pill for link counts and labels
- [`Command`](demo/docs/pages/command.mdx) compound primitives ([`Command`](demo/docs/pages/command.mdx), `CommandDialog`, input/list/item parts) built on cmdk
- `CommandDialog` `shortcut` prop and `useCommandShortcut` hook for Cmd/Ctrl+K palette toggle
- `CommandShortcut` trailing key hint chip for command items
- `CommandInput` search icon and optional shortcut badge (inherits from `CommandDialog` when `shortcut` is set)
- `CommandGroup` `loading` and `loadingLabel` props for per-group async result loading
- `formatCommandShortcutLabels` helper and `useCommandDialog` hook
- [`Dialog`](demo/docs/pages/dialog.mdx) compound primitives ([`Dialog`](demo/docs/pages/dialog.mdx), `DialogTrigger`, `DialogPortal`, `DialogOverlay`, `DialogContent`, `DialogTitle`, `DialogDescription`, `DialogClose`) built on Radix Dialog
- [`Modal`](demo/docs/pages/modal.mdx) compound primitives ([`Modal`](demo/docs/pages/modal.mdx), `ModalTrigger`, `ModalPortal`, `ModalOverlay`, `ModalContent`, `ModalHeader`, `ModalTitle`, `ModalDescription`, `ModalBody`, `ModalFooter`, `ModalClose`) for near full-viewport shell layouts
- [`Sheet`](demo/docs/pages/sheet.mdx) compound primitives ([`Sheet`](demo/docs/pages/sheet.mdx), `SheetTrigger`, `SheetPortal`, `SheetOverlay`, `SheetContent`, `SheetHeader`, `SheetTitle`, `SheetDescription`, `SheetBody`, `SheetFooter`, `SheetClose`) for edge-sliding panels with `side` (`top`, `right`, `bottom`, `left`)
- [`Badge`](demo/docs/pages/badge.mdx) component with semantic variants (`default`, `primary`, `success`, `warning`, `error`, `outline`) and `sm` / `md` sizes
- [`Breadcrumb`](demo/docs/pages/breadcrumb.mdx) compound primitives ([`Breadcrumb`](demo/docs/pages/breadcrumb.mdx), `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`, `BreadcrumbPage`, `BreadcrumbSeparator`, `BreadcrumbEllipsis`) for hierarchical navigation trails
- [`ProgressBar`](demo/docs/pages/progress-bar.mdx) component with semantic variants (`default`, `success`, `warning`, `error`), `sm` / `md` sizes, and determinate / indeterminate modes
- Hooks module: `useSearchParamOverlay`, `useDialogSearchParam`, and `useModalSearchParam` for URL search-param overlay state with flat prefixed data params (`dialog.userId`, etc.), `data`, `openWith`, and `SearchParamOverlayState`; includes `createSearchParamAdapter`, `createBrowserSearchParamAdapter`, and `readOverlayData` / `writeOverlayData` / `clearOverlayData` utilities
- Dialog documentation page at `/docs/dialog` with props and exported types
- Modal documentation page at `/docs/modal` with props and exported types
- Sheet documentation page at `/docs/sheet` with props and exported types
- Badge documentation page at `/docs/badge` with props and exported types
- Breadcrumb documentation page at `/docs/breadcrumb` with props and exported types
- ProgressBar documentation page at `/docs/progress-bar` with props and exported types
- Hooks documentation page at `/docs/hooks` with URL overlay examples and adapter patterns
- Sidebar documentation page at `/docs/sidebar` with props and exported types
- Command documentation page at `/docs/command` with props and exported types

### Changed

- Sidebar desktop appearance: card panel with neutral active state and collapsible icon rail
- Command inline results render in a floating popover so the search field height stays fixed
- Command shortcut badges use a single unified chip (e.g. `⌘` `K`) instead of separate key caps per key
- Command dialog input shows the keyboard shortcut badge automatically when `shortcut` is set
- Component authoring rule requires full responsive behavior (320px-desktop, touch targets, reduced motion, docs preview checks)

## [1.5.0] - 2026-06-15

### Added

- [`RadioGroup`](demo/docs/pages/radio-group.mdx) and `Radio` components with optional labels and part-level `classNames`
- RadioGroup documentation page at `/docs/radio-group` with props and exported types
- `Radio.description` for optional secondary text under each option label
- `RadioGroup.variant="card"` choice card layout with bordered selectable surfaces
- [`Tabs`](demo/docs/pages/tabs.mdx) compound primitives ([`Tabs`](demo/docs/pages/tabs.mdx), `TabsList`, `TabsTrigger`, `TabsContent`) with `default` and `line` variants
- Tabs documentation page at `/docs/tabs` with props and exported types

### Changed

- Tabs panels animate in with a fade and slide on tab switch; disabled when `prefers-reduced-motion: reduce` is set
- Line variant tabs use a sliding underline indicator instead of per-trigger borders
- Docs nav, README component sections, and `src/index.ts` exports list components alphabetically
- Component authoring rule requires alphabetical ordering when adding components to nav, README, and exports

## [1.4.0] - 2026-06-14

### Added

- [`Button`](demo/docs/pages/button.mdx) component with primary, secondary, outline, and ghost variants, loading spinner, and disabled state
- `ButtonClassNames` and `classNames` prop for part-level Tailwind/class overrides (`root`, `label`, `spinner`)
- Button documentation page at `/docs/button` with props and exported types
- [`Checkbox`](demo/docs/pages/checkbox.mdx) component with optional label and part-level `classNames`
- Checkbox documentation page at `/docs/checkbox` with props and exported types
- [`Dropdown`](demo/docs/pages/dropdown.mdx) select-style component with clearable support and part-level `classNames`
- Dropdown documentation page at `/docs/dropdown` with props and exported types
- [`Popover`](demo/docs/pages/popover.mdx) compound primitives ([`Popover`](demo/docs/pages/popover.mdx), `PopoverTrigger`, `PopoverContent`, etc.) with styled content surface
- Popover documentation page at `/docs/popover` with props and exported types
- Cursor rule `.cursor/rules/gsl-component-authoring.mdc` for component conventions

### Changed

- Radix UI packages moved from peer dependencies to dependencies so a single `npm install @rfdtech/components` is sufficient
- `FieldMappingSelect` in BulkImportModal now wraps the public [`Dropdown`](demo/docs/pages/dropdown.mdx) component
- Dropdown trigger uses Lucide `ChevronDown` instead of a text glyph; adds `lucide-react` as a dependency
- Popover docs example demonstrates an action menu pattern with `PopoverClose`; adds menu utility classes (`gsl-popover--menu`, `gsl-popover__menu`, `gsl-popover__menu-item`)
- AppSwitcher app icons render image URLs as round cropped icons
- [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) is data-only: pass `apps` directly and control loading with the `loading` prop; panel shows a Lucide spinner while loading

### Removed

- [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) remote fetch via `baseUrl` / `accessToken`
- `useMeApps`, `fetchMeApps`, `MeAppsFetchError`, `buildMeAppsUrl`, `createMeAppsRequestInit`, `mapMeAppToAppItem`, `mapMeAppsToAppItems`
- `MeApp`, `MeAppsResponse`, `UseMeAppsOptions`, `UseMeAppsReturn`, and `AppItem.metadata`

## [1.3.0] - 2026-06-14

### Added

- `ThemeProvider` and `useTheme()` for light, dark, and system themes
- Layered theme CSS (`base`, `light`, `dark`) with shared z-index tokens
- Theme documentation page at `/docs/theme`

### Changed

- Theme CSS loads once from the library entry instead of per-component imports
- `ThemeProvider` syncs `data-gsl-theme` to `document.documentElement` so portaled modals and popovers inherit the active palette

## [1.2.0] - 2026-06-14

### Added

- Radix UI primitives as peer dependencies (`@radix-ui/react-popover`, `@radix-ui/react-dialog`, `@radix-ui/react-alert-dialog`, `@radix-ui/react-select`, `@radix-ui/react-radio-group`, `@radix-ui/react-slot`)

### Changed

- [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) now uses `@radix-ui/react-popover` for the app grid panel
- [`BulkImportModal`](demo/docs/pages/bulk-import-modal.mdx) now uses `@radix-ui/react-dialog` and `@radix-ui/react-alert-dialog` for the modal shell and exit confirmation
- Column mapping in [`BulkImportModal`](demo/docs/pages/bulk-import-modal.mdx) uses `@radix-ui/react-select`
- Header row selection uses `@radix-ui/react-radio-group`

### Removed

- Custom popover, dialog, and field-mapping dropdown implementations replaced by Radix primitives

## [1.0.3] - 2026-06-12

### Added

- Changelog page in docs (`/docs/changelog`) and root `CHANGELOG.md`

## [1.0.2] - 2026-06-12

### Added

- `DataTable` component with column sorting, pagination, loading state, and empty state
- `Pagination` component (standalone; composed by `DataTable`)
- Interactive documentation site at `/docs` with MDX pages, syntax highlighting, and preview/code tabs
- Demo app routing split into Demo and Docs pages with a sectioned docs sidebar

### Changed

- `DataTable` is static-only: parents pass `data` and control fetching with a `loading` prop (async `loadData` removed)
- Demo app refactored into `DemoPage` and `DocsPage` with shared `DemoLayout`

## [1.0.0] - 2026-06-11

### Added

- [`Dropdown`](demo/docs/pages/dropdown.mdx) single-value select component
- `DropdownMenu` action menu component
- [`Combobox`](demo/docs/pages/combobox.mdx) async search component with debounced `loadOptions`
- `prepublishOnly` script to run typecheck, tests, and build before publishing

### Changed

- [`BulkImportModal`](demo/docs/pages/bulk-import-modal.mdx) column mapping uses an internal field-mapping dropdown
- README expanded with component usage and style import instructions

### Removed

- [`Dropdown`](demo/docs/pages/dropdown.mdx), [`Combobox`](demo/docs/pages/combobox.mdx), `DropdownMenu`, `DataTable`, and `Pagination` components

## [0.4.0] - 2026-06-11

### Added

- [`AppSwitcher`](demo/docs/pages/app-switcher.mdx) component for switching between GSL systems
- [`BulkImportModal`](demo/docs/pages/bulk-import-modal.mdx) multi-step import flow with editable rows and exit confirmation

### Changed

- Package renamed to `@rfdtech/components`
- Bulk import stepper animations, accessibility, and responsive styling improvements
