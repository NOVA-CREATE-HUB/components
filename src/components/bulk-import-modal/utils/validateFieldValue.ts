import type { BulkImportField } from "../../../types/bulk-import-modal";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const PHONE_PATTERN = /^[+]?[\d\s().-]{7,}$/;

const BOOLEAN_VALUES = new Set(["true", "false", "yes", "no", "1", "0"]);

interface PreparedFieldRules {
  pattern?: RegExp;
  options?: Set<string>;
  optionsMessage?: string;
}

function normalizeValue(value: string, field: BulkImportField) {
  const shouldTrim = field.trim !== false;

  return shouldTrim ? value.trim() : value;
}

function validateType(value: string, field: BulkImportField): string | null {
  const type = field.type ?? "string";

  if (type === "string") {
    return null;
  }

  switch (type) {
    case "email":
      return EMAIL_PATTERN.test(value) ? null : "Must be a valid email address";
    case "number":
      if (value.length === 0 || Number.isNaN(Number(value))) {
        return "Must be a valid number";
      }

      return null;
    case "integer":
      if (value.length === 0 || !/^-?\d+$/.test(value)) {
        return "Must be a valid integer";
      }

      return null;
    case "date":
      if (!DATE_PATTERN.test(value) || Number.isNaN(Date.parse(value))) {
        return "Must be a valid date (YYYY-MM-DD)";
      }

      return null;
    case "boolean":
      return BOOLEAN_VALUES.has(value.toLowerCase())
        ? null
        : "Must be true/false, yes/no, or 1/0";
    case "url":
      try {
        new URL(value);

        return null;
      } catch {
        return "Must be a valid URL";
      }

    case "phone":
      return PHONE_PATTERN.test(value) ? null : "Must be a valid phone number";
    default:
      return null;
  }
}

function validateLength(value: string, field: BulkImportField): string | null {
  if (field.minLength !== undefined && value.length < field.minLength) {
    return `Must be at least ${field.minLength} characters`;
  }

  if (field.maxLength !== undefined && value.length > field.maxLength) {
    return `Must be at most ${field.maxLength} characters`;
  }

  return null;
}

function validateNumericRange(value: string, field: BulkImportField): string | null {
  if (field.min === undefined && field.max === undefined) {
    return null;
  }

  if (field.type !== "number" && field.type !== "integer") {
    return null;
  }

  const numericValue = Number(value);

  if (Number.isNaN(numericValue)) {
    return null;
  }

  if (field.min !== undefined && numericValue < field.min) {
    return `Must be at least ${field.min}`;
  }

  if (field.max !== undefined && numericValue > field.max) {
    return `Must be at most ${field.max}`;
  }

  return null;
}

function validatePattern(value: string, field: BulkImportField, prepared?: PreparedFieldRules): string | null {
  if (!field.pattern) {
    return null;
  }

  const regex = prepared?.pattern ?? (
    field.pattern instanceof RegExp ? field.pattern : new RegExp(field.pattern)
  );

  if (prepared) prepared.pattern = regex;

  return regex.test(value)
    ? null
    : field.patternMessage ?? "Value does not match the required pattern";
}

function validateOptions(value: string, field: BulkImportField, prepared?: PreparedFieldRules): string | null {
  if (!field.options || field.options.length === 0) {
    return null;
  }

  if (prepared && !prepared.options) {
    prepared.options = new Set(field.optionsIgnoreCase
      ? field.options.map((option) => option.toLowerCase())
      : field.options);
  }

  const matches = prepared?.options
    ? prepared.options.has(field.optionsIgnoreCase ? value.toLowerCase() : value)
    : field.optionsIgnoreCase
      ? field.options.some((option) => option.toLowerCase() === value.toLowerCase())
      : field.options.includes(value);

  if (matches) return null;

  const message = prepared?.optionsMessage ?? field.optionsMessage ?? `Must be one of: ${field.options.join(", ")}`;

  if (prepared) prepared.optionsMessage = message;

  return message;
}

function validateValue(
  field: BulkImportField,
  rawValue: string,
  prepared?: PreparedFieldRules,
): string | null {
  // File fields hold no cell value: validateMappedRows checks the attached file.
  if (field.type === "file") {
    return null;
  }

  const value = normalizeValue(rawValue, field);

  if (field.required && value.length === 0) {
    return "Required field is empty";
  }

  if (value.length === 0) {
    return null;
  }

  return (
    validateType(value, field) ??
    validateLength(value, field) ??
    validateNumericRange(value, field) ??
    validatePattern(value, field, prepared) ??
    validateOptions(value, field, prepared) ??
    field.validate?.(value) ??
    null
  );
}

export function validateFieldValue(field: BulkImportField, rawValue: string): string | null {
  return validateValue(field, rawValue);
}

export function prepareFieldValidator(field: BulkImportField): (rawValue: string) => string | null {
  const prepared: PreparedFieldRules = {};

  return (rawValue) => validateValue(field, rawValue, prepared);
}

export function getFieldHint(field: BulkImportField): string | null {
  if (field.description) {
    return field.example
      ? `${field.description} Example: ${field.example}`
      : field.description;
  }

  const hints: string[] = [];

  if (field.type && field.type !== "string") {
    hints.push(`Type: ${field.type}`);
  }

  if (field.pattern) {
    const patternText =
      field.pattern instanceof RegExp
        ? field.pattern.source
        : field.pattern;

    hints.push(`Pattern: ${patternText}`);
  }

  if (field.minLength !== undefined || field.maxLength !== undefined) {
    if (
      field.minLength !== undefined &&
      field.maxLength !== undefined
    ) {
      hints.push(`Length: ${field.minLength}-${field.maxLength}`);
    } else if (field.minLength !== undefined) {
      hints.push(`Min length: ${field.minLength}`);
    } else {
      hints.push(`Max length: ${field.maxLength}`);
    }
  }

  if (field.min !== undefined || field.max !== undefined) {
    if (field.min !== undefined && field.max !== undefined) {
      hints.push(`Range: ${field.min}-${field.max}`);
    } else if (field.min !== undefined) {
      hints.push(`Min: ${field.min}`);
    } else {
      hints.push(`Max: ${field.max}`);
    }
  }

  if (field.options?.length) {
    hints.push(`Allowed: ${field.options.join(", ")}`);
  }

  if (field.example) {
    hints.push(`Example: ${field.example}`);
  }

  return hints.length > 0 ? hints.join(" · ") : null;
}

export function getFieldExampleValue(field: BulkImportField): string {
  if (field.example?.trim()) {
    return field.example.trim();
  }

  if (field.options?.length) {
    return field.options[0];
  }

  const type = field.type ?? "string";

  switch (type) {
    case "email":
      return "user@example.com";
    case "number":
    case "integer":
      return field.min !== undefined ? String(field.min) : "0";
    case "date":
      return "2024-01-15";
    case "boolean":
      return "true";
    case "url":
      return "https://example.com";
    case "phone":
      return "+233 20 000 0000";
    default:
      break;
  }

  if (field.patternMessage) {
    const formatMatch = field.patternMessage.match(/format\s+(.+)$/i);

    if (formatMatch?.[1]) {
      return formatMatch[1].trim();
    }
  }

  // No example can be given: the template cell stays empty rather than showing a dash.
  return "";
}
