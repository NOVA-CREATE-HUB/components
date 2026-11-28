/** Dropdown can inherit Field labels; standalone Combobox requires an ARIA name. */
import { describe, it } from "vitest";
import type { ComboboxProps } from "./combobox";
import type { DropdownProps } from "./dropdown";

const dropdownBase = {
	value: null,
	onValueChange: (_value: string | null) => {},
	options: [],
};

const comboboxBase = {
	value: null,
	onValueChange: (_value: string | null) => {},
	options: [],
};

describe("Dropdown supports explicit and Field-supplied names", () => {
	it("accepts aria-label", () => {
		const props: DropdownProps = {
			...dropdownBase,
			"aria-label": "Rows per page",
		};

		void props;
	});

	it("accepts aria-labelledby", () => {
		const props: DropdownProps = {
			...dropdownBase,
			"aria-labelledby": "status-label",
		};

		void props;
	});

	it("allows Field to supply the name", () => {
		const props: DropdownProps = dropdownBase;
		void props;
	});

});

describe("Combobox requires an accessible name", () => {
	it("accepts aria-label", () => {
		const props: ComboboxProps = {
			...comboboxBase,
			"aria-label": "Assignee",
		};

		void props;
	});

	it("rejects a combobox with no name at all", () => {
		// @ts-expect-error - an unnamed Combobox announces its value, not its purpose
		const props: ComboboxProps = comboboxBase;
		void props;
	});
});
