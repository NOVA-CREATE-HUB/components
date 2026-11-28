import { useMemo } from "react";
import type { FacetFilterProps } from "../../types/item-browser";
import { cn } from "../../utils/cn";
import { Combobox } from "../combobox/Combobox";
import "./styles/item-browser.css";

/** The "All" entry's value. Picking it empties the facet instead of adding a value. */
const ALL_VALUE = "__all__";

/**
 * One facet of a collection, e.g. Directorate: pick any number of values, OR-ed
 * within the facet. "All" leads the list so a narrowed facet is always one
 * click from wide again, each value can carry its count, and the trigger reads
 * the facet's name with how many values are picked.
 */
export function FacetFilter({
  label,
  value,
  onValueChange,
  options,
  allLabel,
  name,
  loading = false,
  disabled = false,
  hasMore = false,
  onLoadMore,
  loadingMore,
  loadingMoreLabel,
  className,
}: FacetFilterProps) {
  const everyLabel = allLabel ?? `All ${label.toLowerCase()}`;
  const allInForce = value.length === 0;

  const comboboxOptions = useMemo(
    () => [
      { value: ALL_VALUE, label: everyLabel },
      // Sorted on what the reader sees, and a picked value stays listed even if the server dropped it.
      ...[
        ...options,
        ...value
          .filter((picked) => !options.some((option) => option.value === picked))
          .map((picked) => ({ value: picked, label: picked })),
      ].sort((left, right) => left.label.localeCompare(right.label)),
    ],
    [options, value, everyLabel],
  );

  const change = (next: string[]) => {
    // "All" was just ticked on a narrowed facet: widen it.
    if (!allInForce && next.includes(ALL_VALUE)) {
      onValueChange([]);

      return;
    }

    const picked = next.filter((entry) => entry !== ALL_VALUE);

    // Every value ticked one by one is the same as All.
    const everyOption =
      !hasMore && options.length > 0 && options.every((option) => picked.includes(option.value));

    onValueChange(everyOption ? [] : picked);
  };

  return (
    <div className={cn("nova-facet-filter", className)}>
      {/* The facet's own form value, so a TableFilter reads the picked values and never "All". */}
      {name ? <input type="hidden" name={name} value={value.join(",")} readOnly /> : null}
      <Combobox
        multiple
        aria-label={`Filter by ${label.toLowerCase()}`}
        // Nothing picked means every value is in force, so "All" shows ticked.
        value={allInForce ? [ALL_VALUE] : value}
        onValueChange={change}
        options={comboboxOptions}
        placeholder={everyLabel}
        selectedLabel={() => (allInForce ? everyLabel : label)}
        searchPlaceholder={`Search ${label.toLowerCase()}...`}
        loading={loading}
        disabled={disabled}
        hasMore={hasMore}
        onLoadMore={onLoadMore}
        loadingMore={loadingMore}
        loadingMoreLabel={loadingMoreLabel}
        classNames={{ trigger: allInForce ? undefined : "nova-facet-filter__trigger--counted" }}
      />
      {allInForce ? null : (
        <span className="nova-facet-filter__count" aria-hidden="true">
          {value.length}
        </span>
      )}
    </div>
  );
}
