import { useCallback, useEffect, useRef, useState } from "react";
import { InfiniteCursor } from "@nova-create-hub/components";

const TOTAL = 40;

const PAGE = 8;

/** A scroll box that fetches its next page as the cursor scrolls into view. */
export function InfiniteScrollExample() {
  const [count, setCount] = useState(PAGE);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const loadNext = useCallback(() => {
    setLoading(true);
    // Stand-in for your request: add the next page when it comes back.
    timer.current = setTimeout(() => {
      setCount((value) => Math.min(TOTAL, value + PAGE));
      setLoading(false);
    }, 800);
  }, []);

  return (
    // rules-allow: no-faux-button a scrolling region has to take focus so keyboard users can scroll it (WCAG 2.1.1)
    <div
      role="region"
      aria-label="Cases"
      tabIndex={0}
      style={{ height: 320, width: "100%", overflowY: "auto", display: "flex", flexDirection: "column", gap: 12 }}
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={index}
          style={{
            padding: "16px 20px",
            borderRadius: "var(--nova-radius-xl)",
            background: "var(--nova-surface-subtle)",
          }}
        >
          Case {index + 1}
        </div>
      ))}
      <InfiniteCursor
        enabled={count < TOTAL}
        loadNext={loadNext}
        loading={loading}
        label="Loading more cases"
      />
      {count >= TOTAL ? <p style={{ margin: 0, textAlign: "center" }}>That is all {TOTAL}.</p> : null}
    </div>
  );
}
