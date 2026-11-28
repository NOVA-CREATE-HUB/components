import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach } from "vitest";

// findBy and waitFor give up after 1s by default; under heavy machine load a
// popover can take longer to mount and a debounced validation longer to
// finish, so they wait up to 15s. A passing wait still resolves as soon as
// its condition holds.
configure({ asyncUtilTimeout: 15000 });

// Set the default react-router adapter for tests
import { setRouterAdapter, setRouterSearchState } from "../adapters/registry";
import { useReactRouterAdapter, useReactRouterSearchState } from "../adapters/react-router-adapter";

setRouterAdapter(useReactRouterAdapter);

setRouterSearchState(useReactRouterSearchState);

// jsdom 31 computes styles from the imported stylesheets, so Radix Presence now sees a
// closing keyframe animation and waits for an `animationend` that jsdom never fires.
// Animations are off in tests, as they are for a reader who prefers reduced motion.
const noAnimations = document.createElement("style");

noAnimations.textContent = "*, *::before, *::after { animation: none !important; }";

document.head.append(noAnimations);

if (!window.matchMedia) {
	window.matchMedia = (query: string) => ({
		matches: false,
		media: query,
		onchange: null,
		addEventListener: () => {},
		removeEventListener: () => {},
		addListener: () => {},
		removeListener: () => {},
		dispatchEvent: () => false,
	});
}

if (!HTMLElement.prototype.hasPointerCapture) {
	HTMLElement.prototype.hasPointerCapture = () => false;
}

if (!HTMLElement.prototype.setPointerCapture) {
	HTMLElement.prototype.setPointerCapture = () => {};
}

if (!HTMLElement.prototype.releasePointerCapture) {
	HTMLElement.prototype.releasePointerCapture = () => {};
}

if (!HTMLElement.prototype.scrollIntoView) {
	HTMLElement.prototype.scrollIntoView = () => {};
}

if (typeof ResizeObserver === "undefined") {
	globalThis.ResizeObserver = class ResizeObserver {
		observe() {}
		unobserve() {}
		disconnect() {}
	};
}

afterEach(() => {
	cleanup();
});
