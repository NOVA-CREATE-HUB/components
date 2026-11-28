import { forwardRef, useId, useMemo, type CSSProperties } from "react";
import type { LogoIntroProps } from "../../types/logo-intro";
import { cn } from "../../utils/cn";
import { noAnimateProps } from "../../utils/noAnimate";
import novaSeal from "../nova-logo/assets/seal-light.png?no-inline";
import novaSealDark from "../nova-logo/assets/seal-dark.png?no-inline";
import "./styles/logo-intro.css";

/** The seal is drawn on a 250 unit square: centre 125, lettering band from radius 76 to 108. */
const CENTRE = 125;

const OUTER_RADIUS = 107;

const BAND_RADIUS = 92;

const BAND_WIDTH = 34;

const CORE_RADIUS = 77;

const ORBIT_RADIUS = 118;

const TICKS = [0, 45, 90, 135, 180, 225, 270, 315];

/**
 * The NOVA CREATE HUB seal, constructed in front of the reader: gold guide circles and
 * axes are drawn first, the lettering band sweeps round them, the emblem
 * grows out of the centre, and a gold arc then orbits the finished seal for
 * as long as the wait lasts. The seal itself is the issued artwork, revealed
 * through SVG masks, so it is exact at every step.
 */
export const LogoIntro = /* @__PURE__ */ forwardRef<HTMLDivElement, LogoIntroProps>(function LogoIntro(
  { size = 120, label = "Loading", showLabel = false, noAnimate, classNames, className, style, ...props },
  ref,
) {
  const id = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bandMask = `nova-logo-intro-band-${id}`;
  const coreMask = `nova-logo-intro-core-${id}`;

  // The size comes from a prop, so it is a genuinely dynamic value.
  // SAFETY: CSSProperties has no index for custom properties; the object holds the caller's style plus one of them.
  const rootStyle = useMemo(() => ({ ...style, "--nova-logo-intro-size": `${size}px` }) as CSSProperties, [size, style]);

  return (
    <div
      ref={ref}
      role="status"
      className={cn("nova-logo-intro", classNames?.root, className)}
      style={rootStyle}
      {...noAnimateProps(noAnimate)}
      {...props}
    >
      <svg className={cn("nova-logo-intro__seal", classNames?.seal)} viewBox="0 0 250 250" aria-hidden="true" focusable="false">
        <defs>
          <mask id={bandMask} maskUnits="userSpaceOnUse" x="0" y="0" width="250" height="250">
            <circle
              className="nova-logo-intro__band-sweep"
              cx={CENTRE}
              cy={CENTRE}
              r={BAND_RADIUS}
              pathLength={1}
              fill="none"
              stroke="#fff"
              strokeWidth={BAND_WIDTH}
              transform={`rotate(-90 ${CENTRE} ${CENTRE})`}
            />
          </mask>
          <mask id={coreMask} maskUnits="userSpaceOnUse" x="0" y="0" width="250" height="250">
            <circle className="nova-logo-intro__core-grow" cx={CENTRE} cy={CENTRE} r={CORE_RADIUS} fill="#fff" />
          </mask>
        </defs>

        <g className="nova-logo-intro__guides">
          <circle
            className="nova-logo-intro__guide nova-logo-intro__guide--outer"
            cx={CENTRE}
            cy={CENTRE}
            r={OUTER_RADIUS}
            pathLength={1}
            transform={`rotate(-90 ${CENTRE} ${CENTRE})`}
          />
          <circle
            className="nova-logo-intro__guide nova-logo-intro__guide--inner"
            cx={CENTRE}
            cy={CENTRE}
            r={CORE_RADIUS}
            pathLength={1}
            transform={`rotate(90 ${CENTRE} ${CENTRE}) scale(1 -1) translate(0 -250)`}
          />
          <line className="nova-logo-intro__axis" x1={CENTRE} y1={8} x2={CENTRE} y2={242} pathLength={1} />
          <line className="nova-logo-intro__axis" x1={8} y1={CENTRE} x2={242} y2={CENTRE} pathLength={1} />
          {TICKS.map((angle, index) => (
            <line
              key={angle}
              className={`nova-logo-intro__tick nova-logo-intro__tick--${index}`}
              x1={CENTRE}
              y1={CENTRE - OUTER_RADIUS - 6}
              x2={CENTRE}
              y2={CENTRE - OUTER_RADIUS + 6}
              transform={`rotate(${angle} ${CENTRE} ${CENTRE})`}
            />
          ))}
        </g>

        {/* The navy-edged seal on a light page, the gold-edged seal on a dark one: each holds its outline against its page. */}
        <g className="nova-logo-intro__art nova-logo-intro__art--light">
          <image href={novaSeal} x="0" y="0" width="250" height="250" mask={`url(#${bandMask})`} />
          <image href={novaSeal} x="0" y="0" width="250" height="250" mask={`url(#${coreMask})`} />
        </g>
        <g className="nova-logo-intro__art nova-logo-intro__art--dark">
          <image href={novaSealDark} x="0" y="0" width="250" height="250" mask={`url(#${bandMask})`} />
          <image href={novaSealDark} x="0" y="0" width="250" height="250" mask={`url(#${coreMask})`} />
        </g>

        <circle
          className="nova-logo-intro__orbit"
          cx={CENTRE}
          cy={CENTRE}
          r={ORBIT_RADIUS}
          pathLength={1}
        />
      </svg>
      <span className={cn("nova-logo-intro__label", !showLabel && "nova-logo-intro__label--hidden", classNames?.label)}>{label}</span>
    </div>
  );
});
