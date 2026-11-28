/**
 * Accessible-name props for a picker trigger whose visible text is its value
 * (DateSelector, DateRangeSelector, TimeSelector). Once a value is picked the
 * text is only the value, so a field label passed as `aria-label` or
 * `aria-labelledby` is joined with it: "Submitted from: 12 Oct 2026".
 *
 * - `aria-label` names the trigger `"<label>: <value>"`, or `"<label>"` when
 *   nothing is picked yet.
 * - `aria-labelledby` points at the consumer's ids and then the trigger's own
 *   text, so the name reads "<label> <value or placeholder>".
 *
 * With neither, nothing is added and the visible text names the trigger.
 */
export function triggerNameProps({
  ariaLabel,
  ariaLabelledBy,
  textId,
  valueText,
}: {
  ariaLabel?: string;
  ariaLabelledBy?: string;
  /** Id of the element holding the trigger's visible text. */
  textId: string;
  /** The formatted value, or empty when nothing is picked. */
  valueText: string;
}) {
  const label = ariaLabel?.trim();
  const labelledBy = ariaLabelledBy?.trim();

  return {
    "aria-label": label ? (valueText ? `${label}: ${valueText}` : label) : undefined,
    "aria-labelledby": labelledBy ? `${labelledBy} ${textId}` : undefined,
  };
}
