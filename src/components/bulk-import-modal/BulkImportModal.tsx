import { CaretLeftIcon } from "@phosphor-icons/react/ssr";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useConfirmBeforeUnload } from "../../hooks/useConfirmBeforeUnload";
import {
  Modal,
  ModalContent,
  ModalTitle,
  ModalHeader,
  ModalFooter,
  ModalBody,
} from "../modal";
import { Button } from "../button/Button";
import { Stepper, Step, StepLabel } from "../stepper";
import { ClientLottie } from "../lottie/ClientLottie";
import { ProgressBar } from "../progress-bar/ProgressBar";
import animationData from "../table/file_processing.json";
import type {
	BulkImportModalProps,
	BulkImportResult,
	SourceColumnMapping,
} from "../../types/bulk-import-modal";
import { BulkImportStep } from "../../types/bulk-import-modal";
import { useBulkImportFlow, useValidationFields } from "./hooks/useBulkImportFlow";
import {
	autoMatchSourceColumns,
	buildAllSourceColumns,
	isRequiredMappingComplete,
} from "./utils/mapRowsToRecords";
import { MatchColumnsStep } from "./steps/MatchColumnsStep";
import { SelectHeaderRowStep } from "./steps/SelectHeaderRowStep";
import { UploadStep } from "./steps/UploadStep";
import { ValidateDataStep } from "./steps/ValidateDataStep";
import { DEFAULT_MAX_FILE_SIZE } from "./constants";
import "./styles/bulk-import-modal.css";

const STEPS = [
	{ id: BulkImportStep.UPLOAD, label: "Upload Document" },
	{ id: BulkImportStep.SELECT_HEADER_ROW, label: "Select header row" },
	{ id: BulkImportStep.MATCH_COLUMNS, label: "Match Columns" },
	{ id: BulkImportStep.VALIDATE_DATA, label: "Validate data" },
] as const;

export function BulkImportModal({
	open,
	onOpenChange,
	fields: inputFields,
	onComplete,
	maxFileSizeBytes = DEFAULT_MAX_FILE_SIZE,
	className,
	defaultState,
	title = "Bulk import",
	size = "max",
	keepOpenOnComplete = false,
	validateResult,
}: BulkImportModalProps) {
	const fields = useValidationFields(inputFields);

	const flow = useBulkImportFlow({
		fields,
		maxFileSizeBytes,
		open,
		defaultState,
	});

	const flowRef = useRef(flow);
	flowRef.current = flow;

	const hasUnsavedProgress = flow.parsed !== null;
	const [confirmExit, setConfirmExit] = useState(false);

	useEffect(() => {
		if (!open) setConfirmExit(false);
	}, [open]);

	const requestOpenChange = useCallback((nextOpen: boolean) => {
		if (!nextOpen && hasUnsavedProgress) setConfirmExit(true);
		else onOpenChange(nextOpen);
	}, [hasUnsavedProgress, onOpenChange]);

	const loadingVerb = useMemo(() => {
		return flow.step === BulkImportStep.VALIDATE_DATA
			? "records validated"
			: "rows parsed";
	}, [flow.step]);

	useConfirmBeforeUnload(hasUnsavedProgress);

	// Draft state stays local to BulkImportModal; committed to flow on Next.
	const dirtyCellsRef = useRef<Record<string, string>>({});

	const stepResultRef = useRef<() => BulkImportResult>(() => ({
		rows: [],
		errors: [],
		warnings: [],
		files: {},
		fileLists: {},
	}));

	const [canConfirm, setCanConfirm] = useState(false);

	// A message from validateResult blocks Confirm. Attaching or discarding rows
	// changes what it judged, so it is withdrawn until the next Confirm.
	const [resultError, setResultError] = useState<string | null>(null);

	useEffect(() => {
		setResultError(null);
	}, [flow.rowFileLists, flow.discardedRows, flow.step]);

	const [headerRowDraft, setHeaderRowDraft] = useState<number | null>(
		flow.headerRowIndex,
	);

	const [matchDraft, setMatchDraft] = useState<{
		mapping: SourceColumnMapping;
		excluded: number[];
	}>({
		mapping: flow.sourceColumnMapping,
		excluded: flow.excludedColumns,
	});

	// Sync drafts from committed flow state when stepping back
	useEffect(() => {
		setHeaderRowDraft(flow.headerRowIndex);
	}, [flow.headerRowIndex]);

	useEffect(() => {
		setMatchDraft({
			mapping: { ...flow.sourceColumnMapping },
			excluded: [...flow.excludedColumns],
		});
	}, [flow.sourceColumnMapping, flow.excludedColumns]);

	const allSourceColumns = useMemo(() => {
		if (!flow.parsed || headerRowDraft === null) return [];

		return buildAllSourceColumns(flow.parsed.rows, headerRowDraft);
	}, [flow.parsed, headerRowDraft]);

	const previewRows = useMemo(() => {
		if (!flow.parsed || headerRowDraft === null) return [];

		return flow.parsed.rows.slice(headerRowDraft + 1);
	}, [flow.parsed, headerRowDraft]);

	const activeMatchColumns = useMemo(
		() =>
			allSourceColumns.filter(
				(col) => !matchDraft.excluded.includes(col.index),
			),
		[allSourceColumns, matchDraft.excluded],
	);

	const canGoNext = useMemo(() => {
		switch (flow.step) {
			case BulkImportStep.UPLOAD:
				return flow.parsed !== null && flow.parseError === null;
			case BulkImportStep.SELECT_HEADER_ROW:
				return headerRowDraft !== null;
			case BulkImportStep.MATCH_COLUMNS:
				return (
					activeMatchColumns.some(
						(col) => (matchDraft.mapping[col.index] ?? null) !== null,
					) &&
					isRequiredMappingComplete(fields, matchDraft.mapping, matchDraft.excluded)
				);
			default:
				return false;
		}
	}, [
		flow.step,
		flow.parsed,
		flow.parseError,
		headerRowDraft,
		activeMatchColumns,
		matchDraft.mapping,
		matchDraft.excluded,
		fields,
	]);

	const handleConfirm = useCallback(() => {
		flowRef.current.applyEdits(dirtyCellsRef.current);
		const result = stepResultRef.current();
		const blocked = validateResult?.(result) ?? null;

		if (blocked) {
			setResultError(blocked);

			return;
		}

		setResultError(null);
		onComplete(result);

		if (!keepOpenOnComplete) onOpenChange(false);
	}, [onComplete, onOpenChange, keepOpenOnComplete, validateResult]);

	const handleFileSelected = useCallback((file: File) => {
		void flowRef.current.handleFile(file);
	}, []);

	const handleGoNext = useCallback(() => {
		if (
			flowRef.current.step === BulkImportStep.SELECT_HEADER_ROW &&
			headerRowDraft !== null
		) {
			flowRef.current.goNext({ headerRowIndex: headerRowDraft });
		} else if (flowRef.current.step === BulkImportStep.MATCH_COLUMNS) {
			// A column no field takes is not imported.
			const unused = allSourceColumns
				.filter((col) => (matchDraft.mapping[col.index] ?? null) === null)
				.map((col) => col.index);

			flowRef.current.goNext({
				sourceColumnMapping: matchDraft.mapping,
				excludedColumns: [...new Set([...matchDraft.excluded, ...unused])],
			});
		} else {
			flowRef.current.goNext();
		}
	}, [headerRowDraft, matchDraft, allSourceColumns]);

	const handleGoBack = useCallback(() => {
		if (flowRef.current.step === BulkImportStep.VALIDATE_DATA) flowRef.current.applyEdits(dirtyCellsRef.current);

		flowRef.current.goBack();
	}, []);

	const handleRemoveFile = useCallback(() => {
		flowRef.current.removeFile();
	}, []);

	const handleGoToStep = useCallback((targetStep: number) => {
		if (targetStep === flowRef.current.step) return;

		if (flowRef.current.step === BulkImportStep.VALIDATE_DATA) flowRef.current.applyEdits(dirtyCellsRef.current);

		if (targetStep === 1 || targetStep === 2 || targetStep === 3 || targetStep === 4) {
      flowRef.current.goToStep(targetStep);
    }
	}, []);

	const preventOverlayClose = useCallback(
		(event: Event) => event.preventDefault(),
		[],
	);

	const handleMappingChange = useCallback(
		(sourceIndex: number, fieldKey: string | null) => {
			setMatchDraft((prev) => {
				const nextMapping = { ...prev.mapping };

				if (fieldKey) {
					for (const [idx, mappedKey] of Object.entries(nextMapping)) {
						if (mappedKey === fieldKey && Number(idx) !== sourceIndex) {
							nextMapping[Number(idx)] = null;
						}
					}
				}

				nextMapping[sourceIndex] = fieldKey;

				return { ...prev, mapping: nextMapping };
			});
		},
		[],
	);

	const handleToggleExcluded = useCallback((sourceIndex: number) => {
		setMatchDraft((prev) => {
			const excluded = prev.excluded.includes(sourceIndex)
				? prev.excluded.filter((i) => i !== sourceIndex)
				: [...prev.excluded, sourceIndex];

			const mapping = { ...prev.mapping, [sourceIndex]: null };

			return { mapping, excluded };
		});
	}, []);

	const handleAutoMap = useCallback(() => {
		if (!flow.parsed || headerRowDraft === null) return;
		const columns = buildAllSourceColumns(flow.parsed.rows, headerRowDraft);
		const mapping = autoMatchSourceColumns(fields, columns);
		setMatchDraft({ mapping, excluded: [] });
	}, [flow.parsed, headerRowDraft, fields]);

	const dialogClass = useMemo(
		() =>
			["nova-bulk-import", className].filter(Boolean).join(" "),
		[className],
	);

	const bodyStepClass = useMemo(() => {
		const map = {
			[BulkImportStep.UPLOAD]:
				"nova-bulk-import__body--upload",
			[BulkImportStep.SELECT_HEADER_ROW]:
				"nova-bulk-import__body--header",
			[BulkImportStep.MATCH_COLUMNS]:
				"nova-bulk-import__body--match",
			[BulkImportStep.VALIDATE_DATA]:
				"nova-bulk-import__body--validate",
		};

		return map[flow.step] ?? "";
	}, [flow.step]);

	return (
		<Modal open={open} onOpenChange={requestOpenChange}>
				<ModalContent
					size={size}
					className={dialogClass}
					showCloseButton
					onInteractOutside={preventOverlayClose}
					aria-describedby={undefined}
				>
					<ModalHeader>
						<ModalTitle>{title}</ModalTitle>
					</ModalHeader>
					<Stepper
						value={flow.step}
						size="md"
						clickable
						onValueChange={handleGoToStep}
						aria-label="Import steps"
					>
						{STEPS.map((stepItem) => (
							<Step key={stepItem.id} value={stepItem.id} disabled={flow.maxStep < stepItem.id}>
								<StepLabel>{stepItem.label}</StepLabel>
							</Step>
						))}
					</Stepper>

					<ModalBody
						className={[
							"nova-bulk-import__body",
							bodyStepClass,
						]
							.filter(Boolean)
							.join(" ")}
					>
						{flow.step === BulkImportStep.UPLOAD && (
							<UploadStep
								fields={fields}
								parseError={flow.parseError}
								isParsing={flow.isParsing}
								maxFileSizeBytes={maxFileSizeBytes}
								onFileSelected={handleFileSelected}
								uploadedFile={flow.uploadedFile}
								onRemoveFile={handleRemoveFile}
							/>
						)}

						{flow.step === BulkImportStep.SELECT_HEADER_ROW && flow.parsed && (
							<SelectHeaderRowStep
								rows={flow.parsed.rows}
								headerRowIndex={headerRowDraft}
								onSelectHeaderRow={setHeaderRowDraft}
							/>
						)}

						{flow.step === BulkImportStep.MATCH_COLUMNS && flow.parsed && (
							<MatchColumnsStep
								fields={fields}
								allSourceColumns={allSourceColumns}
								previewRows={previewRows}
								sourceColumnMapping={matchDraft.mapping}
								excludedColumns={matchDraft.excluded}
								onSourceMappingChange={handleMappingChange}
								onToggleExcludedColumn={handleToggleExcluded}
								onResetMapping={handleAutoMap}
							/>
						)}

						{flow.step === BulkImportStep.VALIDATE_DATA && (
							<ValidateDataStep
								fields={fields}
								mappedRows={flow.editableRows}
								errors={flow.validationErrors}
								discardedRows={flow.discardedRows}
								dirtyCellsRef={dirtyCellsRef}
								stepResultRef={stepResultRef}
								onDiscardSelectedRows={flow.discardSelectedRows}
								onResetDiscardedRows={flow.resetDiscardedRows}
								onCanConfirmChange={setCanConfirm}
								isProcessing={flow.isProcessingLarge}
								rowFiles={flow.rowFiles}
								rowFileLists={flow.rowFileLists}
								onRowFileChange={flow.setRowFile}
								onRowFilesChange={flow.setRowFiles}
							/>
						)}

						<div
							className={[
								"nova-bulk-import__loading",
								flow.isProcessingLarge
									? "nova-bulk-import__loading--visible"
									: "",
							].join(" ")}
						>
							<h3 className="nova-bulk-import__step-title">
								Processing
							</h3>
							<p className="nova-bulk-import__step-note">
								{flow.step === BulkImportStep.VALIDATE_DATA
									? "Validating the records..."
									: "Reading the file..."}
							</p>
							<div className="nova-bulk-import__loading-center">
								<ClientLottie
									animationData={animationData}
									loop
									autoplay
									className="nova-bulk-import__lottie"
								/>
								<div className="nova-bulk-import__loading-bar">
									<ProgressBar value={flow.processingProgress} size="md" />
								</div>
								{flow.processingTotal > 0 && (
									<p className="nova-bulk-import__loading-counter">
										{Math.round(
											(flow.processingProgress / 100) * flow.processingTotal,
										).toLocaleString()}
										{" / "}
										{flow.processingTotal.toLocaleString()} {loadingVerb}
									</p>
								)}
							</div>
						</div>
					</ModalBody>

					{(flow.step > BulkImportStep.UPLOAD ||
						flow.parsed !== null ||
						flow.uploadedFile !== null) && (
						<ModalFooter className="nova-bulk-import__footer">
							{flow.step > BulkImportStep.UPLOAD && (
								<Button
									variant="outline"
									size="md"
									className="nova-bulk-import__footer-action"
									disabled={flow.isProcessingLarge}
									onClick={handleGoBack}
								>
									<CaretLeftIcon size={16} />
									Back
								</Button>
							)}
							{flow.step < BulkImportStep.VALIDATE_DATA ? (
								<Button
									variant="primary"
									size="md"
									className="nova-bulk-import__footer-action"
									disabled={flow.isProcessingLarge || !canGoNext}
									onClick={handleGoNext}
								>
									Next
								</Button>
							) : (
								<>
									{resultError && (
										<p
											role="alert"
											className="nova-bulk-import__footer-error"
										>
											{resultError}
										</p>
									)}
									<Button
										variant="primary"
										size="md"
										className="nova-bulk-import__footer-action"
										disabled={flow.isProcessingLarge || !canConfirm}
										onClick={handleConfirm}
									>
										Confirm
									</Button>
								</>
							)}
						</ModalFooter>
					)}
				</ModalContent>
				<Modal open={open && confirmExit} onOpenChange={setConfirmExit}
					title="Exit import flow"
					description="The progress in this import will not be saved."
					actions={[
						{ label: "Cancel", variant: "outline", onClick: () => setConfirmExit(false) },
						{ label: "Discard", variant: "primary-destructive", onClick: () => { setConfirmExit(false); onOpenChange(false); } },
					]} />
		</Modal>
	);
}
