import { forwardRef, useCallback, type HTMLAttributes } from "react";
import { cn } from "../../utils/cn";
import { Modal, ModalContent, ModalTitle } from "../modal/Modal";
import { ClientLottie } from "../lottie/ClientLottie";
import { ProgressBar } from "../progress-bar/ProgressBar";
import animationData from "./file_processing.json";
import "./styles/progress-modal.css";

interface ProgressModalClassNames {
	root?: string;
}

interface ProgressModalProps extends HTMLAttributes<HTMLDivElement> {
	open: boolean;
	progress?: number;
	classNames?: ProgressModalClassNames;
}

export const ProgressModal = /* @__PURE__ */ forwardRef<HTMLDivElement, ProgressModalProps>(
	function ProgressModal(
		{ open, progress = 0, className, classNames, ...props },
		ref,
	) {
		const prevent = useCallback((e: Event) => e.preventDefault(), []);

		return (
			<Modal open={open} onOpenChange={() => {}}>
					<ModalContent
						ref={ref}
						size="default"
						showCloseButton={false}
						onInteractOutside={prevent}
						onEscapeKeyDown={prevent}
						className={cn(
							"nova-progress-modal",
							classNames?.root,
							className,
						)}
						aria-label="Processing document"
						aria-describedby={undefined}
						{...props}
					>
						<ModalTitle hidden>Processing document</ModalTitle>
						<ClientLottie
							animationData={animationData}
							loop
							autoplay
							style={{ width: 160, height: 160 }}
						/>
						<div className="nova-progress-modal__progress">
							<ProgressBar value={progress} size="md" />
						</div>
					</ModalContent>
			</Modal>
		);
	},
);
