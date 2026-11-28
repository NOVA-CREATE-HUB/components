import { requiredElementOfType } from "../../test/required-element";
import { requiredElement } from "../../test/required-element";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Launchpad } from "./Launchpad";
import { SystemLaunchpadIcon } from "./SystemLaunchpadIcon";
import type { LaunchpadApp } from "../../types/launchpad";

const staticApps: LaunchpadApp[] = [
	{
		id: "mail",
		name: "Mail",
		icon: <SystemLaunchpadIcon name="Mail" />,
		href: "https://mail.example.com",
	},
];

describe("Launchpad", () => {
	afterEach(() => {
		cleanup();
		vi.restoreAllMocks();
	});

	it("renders static apps when the panel is opened, under the fixed Launchpad title", async () => {
		const user = userEvent.setup();

		render(<Launchpad apps={staticApps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		expect(screen.getByText("Launchpad")).toBeInTheDocument();
		expect(screen.getByRole("link", { name: /Mail/i })).toBeInTheDocument();
	});

	it("calls onAppSelect when a static app is chosen", async () => {
		const user = userEvent.setup();
		const onAppSelect = vi.fn();

		render(<Launchpad apps={staticApps} onAppSelect={onAppSelect} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
		await user.click(screen.getByRole("link", { name: /Mail/i }));

		expect(onAppSelect).toHaveBeenCalledWith(
			expect.objectContaining({ id: "mail", name: "Mail" }),
		);
	});

	it("shows a grid skeleton (no apps) when loading is true", async () => {
		const user = userEvent.setup();

		render(<Launchpad apps={[]} loading />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		const skeletonGrid = document.querySelector(
			".nova-launchpad__grid[aria-busy='true']",
		);

		expect(skeletonGrid).toBeInTheDocument();
		expect(
			skeletonGrid?.querySelectorAll(".nova-launchpad__skeleton-item"),
		).toHaveLength(9);
		expect(screen.queryByRole("link")).not.toBeInTheDocument();
	});

	it("renders apps on the shared gradient/overlay tile system, capped at 9", async () => {
		const user = userEvent.setup();

		const apps: LaunchpadApp[] = Array.from({ length: 12 }, (_, i) => ({
			id: `app-${i}`,
			name: `App ${i}`,
			icon: <SystemLaunchpadIcon name={`App ${i}`} />,
		}));

		render(<Launchpad apps={apps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		expect(document.querySelectorAll(".nova-launchpad__tile")).toHaveLength(9);
	});

	it("shows an empty message when not loading and apps is empty", async () => {
		const user = userEvent.setup();

		render(<Launchpad apps={[]} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		expect(screen.getByText("No systems available.")).toBeInTheDocument();
	});

	it("renders the top-right expand button (always, regardless of app count)", async () => {
		const user = userEvent.setup();

		render(<Launchpad apps={staticApps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		expect(
			document.querySelector(".nova-launchpad__see-more-btn"),
		).toBeInTheDocument();
	});

	it("opens the expanded Launchpad modal, showing every app uncapped, when the top-right expand button is clicked", async () => {
		const user = userEvent.setup();

		const apps: LaunchpadApp[] = Array.from({ length: 12 }, (_, i) => ({
			id: `app-${i}`,
			name: `App ${i}`,
			icon: <SystemLaunchpadIcon name={`App ${i}`} />,
		}));

		render(<Launchpad apps={apps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		// Two "See more" controls now exist: the top-right expand button and
		// the text under the grid. Use the top-right one (the expand button)
		// for this test.
		await user.click(
			requiredElement(document.querySelector<HTMLElement>(".nova-launchpad__see-more-btn")),
		);

		expect(
			screen.getByRole("heading", { name: "Launchpad" }),
		).toBeInTheDocument();
		expect(
			document.querySelectorAll(
				".nova-launchpad__expand-grid .nova-launchpad__tile",
			),
		).toHaveLength(12);
	});

	it("does not render the See more text under the grid when apps fit within the cap", async () => {
		const user = userEvent.setup();

		render(<Launchpad apps={staticApps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		expect(
			document.querySelector(".nova-launchpad__see-more"),
		).not.toBeInTheDocument();
	});

	it("renders a muted See more text under the grid when there are more items to be seen", async () => {
		const user = userEvent.setup();

		const apps: LaunchpadApp[] = Array.from({ length: 12 }, (_, i) => ({
			id: `app-${i}`,
			name: `App ${i}`,
			icon: <SystemLaunchpadIcon name={`App ${i}`} />,
		}));

		render(<Launchpad apps={apps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		const seeMore = document.querySelector(".nova-launchpad__see-more");
		expect(seeMore).toBeInTheDocument();
		expect(seeMore).toHaveTextContent("See more");
	});

	it("places the See more text after the grid", async () => {
		const user = userEvent.setup();

		const apps: LaunchpadApp[] = Array.from({ length: 12 }, (_, i) => ({
			id: `app-${i}`,
			name: `App ${i}`,
			icon: <SystemLaunchpadIcon name={`App ${i}`} />,
		}));

		render(<Launchpad apps={apps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		const grid = document.querySelector(".nova-launchpad__grid");
		const seeMore = document.querySelector(".nova-launchpad__see-more");
		expect(grid).not.toBeNull();
		expect(seeMore).not.toBeNull();
		// The grid sits inside its scrolling surface, which comes before the See more line.
		const scroll = grid!.closest(".nova-launchpad__surface")!;
		const scrollPosition = Array.from(scroll.parentElement!.children).indexOf(scroll);

		const seeMorePosition = Array.from(seeMore!.parentElement!.children).indexOf(
			seeMore!,
		);

		expect(scrollPosition).toBeLessThan(seeMorePosition);
	});

	it("opens the expanded modal when the See more text under the grid is clicked", async () => {
		const user = userEvent.setup();

		const apps: LaunchpadApp[] = Array.from({ length: 12 }, (_, i) => ({
			id: `app-${i}`,
			name: `App ${i}`,
			icon: <SystemLaunchpadIcon name={`App ${i}`} />,
		}));

		render(<Launchpad apps={apps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		// The See more under the grid is a separate button from the top-right
		// expand button — they both open the same modal.
		const seeMoreUnderGrid = document.querySelector(
			".nova-launchpad__see-more",
		);

		expect(seeMoreUnderGrid).toBeInstanceOf(HTMLButtonElement);
		await user.click(requiredElementOfType(seeMoreUnderGrid, HTMLButtonElement));

		expect(
			screen.getByRole("heading", { name: "Launchpad" }),
		).toBeInTheDocument();
		expect(
			document.querySelectorAll(
				".nova-launchpad__expand-grid .nova-launchpad__tile",
			),
		).toHaveLength(12);
	});

	it("selecting an app from the expanded modal calls onAppSelect and closes the modal", async () => {
		const user = userEvent.setup();
		const onAppSelect = vi.fn();

		render(<Launchpad apps={staticApps} onAppSelect={onAppSelect} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		// Two "See more" controls now exist; use the top-right expand button.
		await user.click(
			requiredElement(document.querySelector<HTMLElement>(".nova-launchpad__see-more-btn")),
		);
		await user.click(screen.getByRole("link", { name: /Mail/i }));

		expect(onAppSelect).toHaveBeenCalledWith(
			expect.objectContaining({ id: "mail", name: "Mail" }),
		);
		expect(
			screen.queryByRole("heading", { name: "Launchpad" }),
		).not.toBeInTheDocument();
	});

	it("has no role switcher footer", async () => {
		const user = userEvent.setup();

		render(<Launchpad apps={staticApps} />);

		await user.click(screen.getByRole("button", { name: "Open Launchpad" }));

		expect(document.querySelector(".nova-launchpad__footer")).toBeNull();
		expect(screen.queryByText("View as")).toBeNull();
	});

	describe("on a phone", () => {
		const manyApps: LaunchpadApp[] = Array.from({ length: 12 }, (_, index) => ({
			id: `app-${index}`,
			name: `App ${index}`,
			icon: <SystemLaunchpadIcon name={`App ${index}`} />,
		}));

		function mockPhone(matches: boolean) {
			vi.spyOn(window, "matchMedia").mockImplementation(
				(query: string) =>
					({
						matches,
						media: query,
						onchange: null,
						addEventListener: () => {},
						removeEventListener: () => {},
						addListener: () => {},
						removeListener: () => {},
						dispatchEvent: () => false,
					}),
			);
		}

		it("grows the panel in place instead of opening the modal", async () => {
			mockPhone(true);
			const user = userEvent.setup();
			render(<Launchpad apps={manyApps} />);

			await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
			expect(screen.queryByText("App 11")).toBeNull();

			await user.click(screen.getAllByRole("button", { name: "See more" })[0]);

			expect(screen.getByText("App 11")).toBeInTheDocument();
			expect(document.querySelector(".nova-launchpad__expand-grid")).toBeNull();
			expect(document.querySelector(".nova-launchpad__panel--expanded")).not.toBeNull();
			expect(screen.getAllByRole("button", { name: "See less" }).length).toBeGreaterThan(0);
		});

		it("collapses again on See less and when the panel closes", async () => {
			mockPhone(true);
			const user = userEvent.setup();
			render(<Launchpad apps={manyApps} />);

			await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
			await user.click(screen.getAllByRole("button", { name: "See more" })[0]);
			await user.click(screen.getAllByRole("button", { name: "See less" })[0]);
			expect(screen.queryByText("App 11")).toBeNull();
		});

		it("hides the expand button when every app already fits", async () => {
			mockPhone(true);
			const user = userEvent.setup();
			render(<Launchpad apps={staticApps} />);

			await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
			expect(screen.queryByRole("button", { name: "See more" })).toBeNull();
		});

		it("still opens the modal on a wider screen", async () => {
			mockPhone(false);
			const user = userEvent.setup();
			render(<Launchpad apps={manyApps} />);

			await user.click(screen.getByRole("button", { name: "Open Launchpad" }));
			await user.click(screen.getAllByRole("button", { name: "See more" })[0]);

			expect(
				await screen.findByRole("heading", { name: "Launchpad" }),
			).toBeInTheDocument();
			expect(document.querySelector(".nova-launchpad__expand-grid")).not.toBeNull();
		});
	});
});
