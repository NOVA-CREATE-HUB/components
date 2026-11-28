/** LogoIntro draws its own seal, so text given as children is refused at compile time instead of vanishing. */
import { describe, it } from "vitest";
import type { LogoIntroProps } from "./logo-intro";

describe("LogoIntro takes no children", () => {
	it("accepts its own props", () => {
		const props: LogoIntroProps = { label: "Opening the portal", showLabel: true };

		void props;
	});

	it("refuses children", () => {
		// @ts-expect-error The seal replaces anything placed between its tags.
		const props: LogoIntroProps = { children: "Loading" };

		void props;
	});
});
