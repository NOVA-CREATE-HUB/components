/** A field with "Try again" must say, for every failure, whether it is retryable. */
import { describe, it } from "vitest";
import type {
	UploadFieldFileStatus,
	UploadFieldProps,
	UploadFieldRetryableFileStatus,
} from "./upload-field";

const named = { "aria-label": "Attach a file" } as const;

const retry = (_file: File, _index: number) => {};

describe("UploadField retry contract", () => {
	it("accepts statuses without retryable when there is no onRetry", () => {
		const props: UploadFieldProps = {
			...named,
			fileStatuses: [{ status: "failed", error: "Too large" }],
		};

		void props;
	});

	it("accepts onRetry when every failure says whether it is retryable", () => {
		const props: UploadFieldProps = {
			...named,
			fileStatuses: [
				{ status: "uploading", progress: 40 },
				{ status: "completed" },
				{ status: "failed", error: "Network error", retryable: true },
				{ status: "failed", error: "Too large", retryable: false },
			],
			onRetry: retry,
		};

		void props;
	});

	it("rejects onRetry with a failure that leaves retryable off", () => {
		const failed = [{ status: "failed" as const, error: "Network error" }];
		// @ts-expect-error - without retryable the failure would silently lose "Try again"
		const props: UploadFieldProps = { ...named, fileStatuses: failed, onRetry: retry };

		void props;
	});

	it("rejects onRetry with statuses typed as the plain status", () => {
		const statuses: UploadFieldFileStatus[] = [];
		// @ts-expect-error - a plain status may leave retryable off, so it cannot drive a retry
		const props: UploadFieldProps = { ...named, fileStatuses: statuses, onRetry: retry };

		void props;
	});

	it("accepts a retryable status built from a status kind held in a variable", () => {
		function toStatus(kind: UploadFieldRetryableFileStatus["status"]): UploadFieldRetryableFileStatus {
			return kind === "failed" ? { status: kind, retryable: true } : { status: kind };
		}

		void toStatus;
	});
});
