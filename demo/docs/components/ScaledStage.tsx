import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

interface ScaledStageProps {
  /** Width the children are laid out at before scaling down. */
  designWidth: number;
  designHeight: number;
  children: ReactNode;
}

/**
 * Lays children out at a fixed design size and scales that box to the
 * available width, so a full-page screen previews at its real desktop layout
 * inside a narrow column.
 */
export function ScaledStage({ designWidth, designHeight, children }: ScaledStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const host = hostRef.current;

    if (!host) return;
    const measure = () => setScale(Math.min(1, host.clientWidth / designWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(host);

    return () => observer.disconnect();
  }, [designWidth]);

  return (
    <div ref={hostRef} className="demo-docs__scaled-stage" style={{ height: designHeight * scale }}>
      <div
        className="demo-docs__scaled-stage-inner"
        style={{ width: designWidth, height: designHeight, transform: `scale(${scale})` }}
      >
        {children}
      </div>
    </div>
  );
}
