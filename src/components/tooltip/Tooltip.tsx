import * as PopoverPrimitive from "@radix-ui/react-popover";
import { forwardRef, useCallback, useEffect, useRef, useState } from "react";
import type { TooltipProps } from "../../types/tooltip";
import { cn } from "../../utils/cn";
import "./styles/tooltip.css";

const useTooltipScope = /* @__PURE__ */ PopoverPrimitive.createPopoverScope();

export const Tooltip = /* @__PURE__ */ forwardRef<HTMLDivElement, TooltipProps>(
	function Tooltip(
		{ content, side = "top", classNames, className, children },
		ref,
	) {
		const scope = useTooltipScope(undefined);
		const [open, setOpen] = useState(false);

		const timeoutRef = useRef<ReturnType<typeof setTimeout> | undefined>(
			undefined,
		);

		useEffect(() => () => clearTimeout(timeoutRef.current), []);

		const show = useCallback(() => {
			clearTimeout(timeoutRef.current);
			setOpen(true);
		}, []);

		const hide = useCallback(() => {
			clearTimeout(timeoutRef.current);
			timeoutRef.current = setTimeout(() => setOpen(false), 80);
		}, []);

		const handleOpenChange = useCallback((next: boolean) => {
			if (!next) {
				clearTimeout(timeoutRef.current);
				setOpen(false);
			}
		}, []);

		return (
			<div
				ref={ref}
				className={cn("nova-tooltip", classNames?.root, className)}
			>
				<PopoverPrimitive.Root {...scope} open={open} onOpenChange={handleOpenChange}>
					<PopoverPrimitive.Trigger
						{...scope}
						asChild
						onMouseEnter={show}
						onMouseLeave={hide}
						onFocus={show}
						onBlur={hide}
					>
						{children}
					</PopoverPrimitive.Trigger>
					<PopoverPrimitive.Portal {...scope}>
						<PopoverPrimitive.Content
							{...scope}
							side={side}
							sideOffset={4}
							className={cn(
								"nova-tooltip__content",
								`nova-tooltip__content--${side} nova-tooltip__content--${side}`,
								open &&
									"nova-tooltip__content--open",
								classNames?.content,
							)}
							role="tooltip"
							onMouseEnter={show}
							onMouseLeave={hide}
							onOpenAutoFocus={(event) => event.preventDefault()}
							onCloseAutoFocus={(event) => event.preventDefault()}
						>
							{content}
							<PopoverPrimitive.Arrow
								{...scope}
								className="nova-tooltip__arrow"
								width={8}
								height={4}
							/>
						</PopoverPrimitive.Content>
					</PopoverPrimitive.Portal>
				</PopoverPrimitive.Root>
			</div>
		);
	},
);
