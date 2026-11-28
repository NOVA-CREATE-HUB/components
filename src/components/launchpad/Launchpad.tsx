import { ArrowsInIcon, ArrowsOutIcon } from "@phosphor-icons/react/ssr";
import { Children, useCallback, useEffect, useMemo, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useLaunchpad } from "./hooks/useLaunchpad";
import { folderTileId, orderApps, useLaunchpadPreferences } from "./hooks/useLaunchpadPreferences";
import { useMobileLaunchpad } from "./hooks/useMobileLaunchpad";
import { Button } from "../button/Button";
import { Modal, ModalContent, ModalTitle } from "../modal/Modal";
import { LaunchpadGridIcon } from "./LaunchpadGridIcon";
import { LAUNCHPAD_ALL, LaunchpadSurface, launchpadGroups, type LaunchpadTile } from "./LaunchpadSurface";
import type { LaunchpadApp, LaunchpadProps } from "../../types/launchpad";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import { withComponentId } from "../../utils/componentId";
import adinkraSymbolStrip from "./assets/adinkra-symbol.png?no-inline";
import "./styles/launchpad.css";

/**
 * Max tiles in the popover grid, fixed. The rest are reached through "See more" or the expand button, which open the
 * modal with every system; on a phone the panel grows in place instead.
 */
const MAX_APPS = 9;

/** Fixed brand copy — not configurable, so every Launchpad reads identically. */
const TITLE = "Launchpad";

const EXPAND_TITLE = "Launchpad";

const TRIGGER_LABEL = "Open Launchpad";

const SEE_MORE_LABEL = "See more";

const SEE_LESS_LABEL = "See less";


function LaunchpadBase({
	apps,
	loading = false,
	open: controlledOpen,
	onOpenChange,
	onAppSelect,
	trigger,
	presentation = "popover",
	triggerAsChild = false,
	hideTrigger = false,
	returnFocusRef,
	className,
	style,
	showBrandStrip = true,
	noAnimate,
	userKey,
}: LaunchpadProps) {
	const { open, setOpen, close, triggerRef } = useLaunchpad({
		open: controlledOpen,
		onOpenChange,
	});

	// The shared `Tooltip` component is itself built on @radix-ui/react-popover,
	// so wrapping it around this Popover.Trigger would make the trigger's
	// usePopoverContext() resolve to the tooltip's own Popover.Root instead of
	// ours — clicking would toggle the tooltip, never open the panel. Hence a
	// plain, Radix-free hover bubble here instead.
	const [tooltipOpen, setTooltipOpen] = useState(false);
	const [expandOpen, setExpandOpen] = useState(false);
	const isMobile = useMobileLaunchpad();
	// Phone only: the panel itself grows to show every app instead of opening the modal.
	const [panelExpanded, setPanelExpanded] = useState(false);
	const expandedInPanel = isMobile && panelExpanded;
	const directDialog = presentation !== "popover";
	const fullscreen = presentation === "fullscreen" && isMobile;
	const Trigger = directDialog ? DialogPrimitive.Trigger : Popover.Trigger;
	const titleRef = useRef<HTMLHeadingElement>(null);

	const { order, seen, folders, move, markSeen, merge, removeFromFolder, renameFolder } = useLaunchpadPreferences(userKey);
	const [directorate, setDirectorate] = useState(LAUNCHPAD_ALL);
	const [openFolder, setOpenFolder] = useState<string | null>(null);

	// Tiles: every system outside a folder, and each folder the reader made that still holds a system they can open.
	const tiles = useMemo<LaunchpadTile[]>(() => {
		const byId = new Map(apps.map((app) => [app.id, app]));

		const shown = folders.map((folder) => ({ kind: "folder" as const, id: folderTileId(folder.id), folderId: folder.id, name: folder.name, apps: folder.apps.flatMap((id) => byId.get(id) ?? []) }));
		// A folder is two systems or more: one whose other systems the reader can no longer open shows that system as a
		// plain tile, in the place the folder holds, not at the end of the grid.
		const folderTiles = shown.filter((folder) => folder.apps.length > 1);
		const lone = new Map(shown.flatMap((folder) => (folder.apps.length === 1 && folder.apps[0] ? [[folder.id, folder.apps[0].id] as const] : [])));
		const placed = order.map((id) => lone.get(id) ?? id);

		const filed = new Set(folderTiles.flatMap((folder) => folder.apps.map((app) => app.id)));
		const appTiles = apps.filter((app) => !filed.has(app.id)).map((app) => ({ kind: "app" as const, id: app.id, app }));

		return orderApps([...appTiles, ...folderTiles], placed);
	}, [apps, folders, order]);

	const orderedApps = useMemo(() => orderApps(apps, order), [apps, order]);
	const tileIds = useMemo(() => tiles.map((tile) => tile.id), [tiles]);

	// A system is new when the reader's saved list has never held it. The first list ever loaded is saved whole, so
	// first use marks nothing.
	const newIds = useMemo(() => {
		if (seen === null) return new Set<string>();

		const known = new Set(seen);

		return new Set(apps.filter((app) => !known.has(app.id)).map((app) => app.id));
	}, [apps, seen]);

	useEffect(() => {
		if (!loading && seen === null && apps.length > 0) markSeen(apps.map((app) => app.id));
	}, [apps, loading, markSeen, seen]);

	useEffect(() => {
		if (!open && !expandOpen) setOpenFolder(null);
	}, [expandOpen, open]);

	const handleOpenAutoFocus = useCallback((event: Event) => {
		if (!directDialog || !titleRef.current) return;

		// Start at the title so opening the directory does not outline an app.
		event.preventDefault();
		titleRef.current.focus({ preventScroll: true });
	}, [directDialog]);

	useEffect(() => {
		if (!open) setPanelExpanded(false);
	}, [open]);

	const handleSeeAll = useCallback(() => {
		// The larger view opens on the whole grid, never on the folder that was open in the panel.
		setOpenFolder(null);

		if (isMobile) {
			setPanelExpanded((current) => !current);

			return;
		}

		close();
		setExpandOpen(true);
	}, [close, isMobile]);

	const handleAppSelect = useCallback(
		(app: LaunchpadApp) => {
			app.onClick?.(app);
			onAppSelect?.(app);
			markSeen([app.id]);

			if (app.href) {
				window.open(app.href, app.href.startsWith("http") ? "_blank" : "_self");
			}

			setExpandOpen(false);
			close();
		},
		[onAppSelect, close, markSeen],
	);

	const handleMove = useCallback(
		(activeId: string, overId: string) =>
			move(tileIds, activeId, overId),
		[move, tileIds],
	);

	const handleMerge = useCallback((targetId: string, appId: string, name: string) => merge(tileIds, targetId, appId, name), [merge, tileIds]);

	const handleRemoveFromFolder = useCallback((folderId: string, appId: string) => removeFromFolder(tileIds, folderId, appId), [removeFromFolder, tileIds]);

	// Escape closes an open folder first, then the Launchpad.
	const handleEscape = useCallback(
		(event: KeyboardEvent) => {
			// Escape while a tile is held puts the tile back; the Launchpad stays open.
			if (document.querySelector(".nova-launchpad__grid--reordering")) {
				event.preventDefault();

				return;
			}

			if (!openFolder) return;

			event.preventDefault();

			// Escape in the folder's name field cancels the rename and leaves the folder open.
			if (document.activeElement?.classList.contains("nova-launchpad__folder-input")) return;

			setOpenFolder(null);
		},
		[openFolder],
	);

	// Offered whenever the reader holds more tiles than the popover shows, whichever tab is up, so the line does not
	// come and go as tabs change. The limit counts tiles, and a folder is one tile however many systems it holds.
	// A directorate tab lists its systems flat, folders opened, so its own length counts too.
	const hasMore = useMemo(() => tiles.length > MAX_APPS || launchpadGroups(orderedApps).some((group) => group.apps.length > MAX_APPS), [orderedApps, tiles.length]);
	const toggleLabel = expandedInPanel ? SEE_LESS_LABEL : SEE_MORE_LABEL;

	const surfaceProps = {
		apps: orderedApps,
		tiles,
		newIds,
		directorate,
		onDirectorateChange: setDirectorate,
		openFolder,
		onOpenFolderChange: setOpenFolder,
		onSelect: handleAppSelect,
		onMove: handleMove,
		onMerge: handleMerge,
		onRemoveFromFolder: handleRemoveFromFolder,
		onRenameFolder: renameFolder,
		noAnimate,
	};

	return (
		<Modal open={directDialog ? open : expandOpen} onOpenChange={directDialog ? setOpen : setExpandOpen}>
			<Popover.Root open={!directDialog && open} onOpenChange={setOpen}>
				<div className={cn("nova-launchpad", triggerAsChild && "nova-launchpad--composed", className)} style={style}>
					{!hideTrigger && <div
						className="nova-launchpad__trigger-wrap"
						onMouseEnter={triggerAsChild ? undefined : () => setTooltipOpen(true)}
						onMouseLeave={triggerAsChild ? undefined : () => setTooltipOpen(false)}
						onFocus={triggerAsChild ? undefined : () => setTooltipOpen(true)}
						onBlur={triggerAsChild ? undefined : () => setTooltipOpen(false)}
					>
						<Trigger asChild ref={triggerRef}>
							{triggerAsChild ? Children.only(trigger) : <button
								type="button"
								className="nova-launchpad__trigger"
								aria-label={TRIGGER_LABEL}
							>
								{trigger ?? <LaunchpadGridIcon />}
							</button>}
						</Trigger>
						{!triggerAsChild && tooltipOpen && (
							<div className="nova-launchpad__trigger-tooltip" role="tooltip">
								{TRIGGER_LABEL}
							</div>
						)}
					</div>}

					<Popover.Portal>
						{!directDialog && <Popover.Content
							className={cn(
								"nova-launchpad__panel nova-float",
								expandedInPanel && "nova-launchpad__panel--expanded",
							)}
							{...noAnimateProps(noAnimate)}
							side="bottom"
							align="end"
							sideOffset={8}
							collisionPadding={16}
							aria-label={TITLE}
							onEscapeKeyDown={handleEscape}
						>
							<div className="nova-launchpad__header">
								<div className="nova-launchpad__title">{TITLE}</div>
								<div className="nova-launchpad__header-actions">
								{isMobile && !hasMore ? null : (
								<Button
									type="button"
									variant="ghost"
									size="sm"
									className="nova-launchpad__see-more-btn"
									onClick={handleSeeAll}
									aria-label={toggleLabel}
									aria-expanded={isMobile ? expandedInPanel : undefined}
								>
									{expandedInPanel ? (
										<ArrowsInIcon size={14} aria-hidden />
									) : (
										<ArrowsOutIcon size={14} aria-hidden />
									)}
								</Button>
								)}
								</div>
							</div>

							{!loading && apps.length === 0 ? (
								<div className="nova-launchpad__status">
									No systems available.
								</div>
							) : null}

							{loading ? (
								<div className="nova-launchpad__grid-scroll">
									<div
										className="nova-launchpad__grid"
										aria-busy="true"
										aria-label="Loading"
									>
										{Array.from({ length: MAX_APPS }).map((_, index) => (
											<div className="nova-launchpad__skeleton-item" key={index}>
												<div className="nova-launchpad__skeleton-icon" />
												<div className="nova-launchpad__skeleton-name" />
											</div>
										))}
									</div>
								</div>
							) : null}

							{!loading && apps.length > 0 ? (
								<LaunchpadSurface {...surfaceProps} size="panel" limit={expandedInPanel ? undefined : MAX_APPS} />
							) : null}

							{!loading && hasMore ? (
								<button
									type="button"
									className="nova-launchpad__see-more"
									onClick={handleSeeAll}
									aria-label={toggleLabel}
									aria-expanded={isMobile ? expandedInPanel : undefined}
								>
									{toggleLabel}
								</button>
							) : null}

							{showBrandStrip ? (
								<img
									src={adinkraSymbolStrip}
									alt=""
									className="nova-launchpad__panel-base"
								/>
							) : null}
						</Popover.Content>}
					</Popover.Portal>
				</div>
			</Popover.Root>

					<ModalContent
						size="max"
						showCloseButton
						{...noAnimateProps(noAnimate)}
						className={cn("nova-launchpad__expand", directDialog && "nova-launchpad__direct", fullscreen && "nova-launchpad__fullscreen")}
						aria-describedby={undefined}
						onOpenAutoFocus={handleOpenAutoFocus}
						onEscapeKeyDown={handleEscape}
						onKeyDown={(event) => {
							if (!directDialog || event.key !== "Tab" || !event.shiftKey || event.target !== titleRef.current) return;

							const closeButton = event.currentTarget.querySelector<HTMLButtonElement>(".nova-modal__close");

							if (closeButton) {
								event.preventDefault();
								closeButton.focus();
							}
						}}
						onCloseAutoFocus={(event) => {
							const destination = returnFocusRef?.current ?? triggerRef.current;

							if (destination?.isConnected) {
								event.preventDefault();
								destination.focus();
							}
						}}
					>
						<ModalTitle ref={titleRef} tabIndex={directDialog ? -1 : undefined} className="nova-launchpad__expand-title">
							{EXPAND_TITLE}
						</ModalTitle>
						{loading || apps.length === 0 ? (
						<div className="nova-launchpad__expand-scroll">
							{loading ? (
								<div className="nova-launchpad__grid" aria-busy="true" aria-label="Loading">
									{Array.from({ length: MAX_APPS }).map((_, index) => (
										<div className="nova-launchpad__skeleton-item" key={index}>
											<div className="nova-launchpad__skeleton-icon" />
											<div className="nova-launchpad__skeleton-name" />
										</div>
									))}
								</div>
							) : <div className="nova-launchpad__status">No systems available.</div>}
						</div>
						) : (
							<LaunchpadSurface {...surfaceProps} size="expand" />
						)}
						{showBrandStrip ? (
							<img
								src={adinkraSymbolStrip}
								alt=""
								className="nova-launchpad__expand-base"
							/>
						) : null}
					</ModalContent>
		</Modal>
	);
}

export const Launchpad = /* @__PURE__ */ withComponentId(LaunchpadBase, "Launchpad");
