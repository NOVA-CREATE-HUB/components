import { forwardRef, useMemo, useState } from "react";
import type { HeroBannerProps } from "../../types/hero-banner";
import { cn } from "../../utils/cn";
import hero1 from "./assets/hero-1.jpg?no-inline";
import hero2 from "./assets/hero-2.jpg?no-inline";
import hero3 from "./assets/hero-3.jpg?no-inline";
import hero4 from "./assets/hero-4.jpg?no-inline";
import hero5 from "./assets/hero-5.jpg?no-inline";
import hero6 from "./assets/hero-6.jpg?no-inline";
import hero7 from "./assets/hero-7.jpg?no-inline";
import hero8 from "./assets/hero-8.jpg?no-inline";
import "./styles/hero-banner.css";

const DEFAULT_IMAGES = [
  { src: hero1, alt: "nova futuristic artwork" },
  { src: hero2, alt: "nova futuristic artwork" },
  { src: hero3, alt: "nova futuristic artwork" },
  { src: hero4, alt: "nova futuristic artwork" },
  { src: hero5, alt: "nova futuristic artwork" },
  { src: hero6, alt: "nova futuristic artwork" },
  { src: hero7, alt: "nova futuristic artwork" },
  { src: hero8, alt: "nova futuristic artwork" },
];

function todayLabel(): string {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Edge-to-edge dashboard hero: greeting, name, current
 * date, and preset artwork selected by variant index.
 * All text is props; the date defaults to today; images are presets.
 */
export const HeroBanner = /* @__PURE__ */ forwardRef<HTMLElement, HeroBannerProps>(
  function HeroBanner(
    {
      greeting = "Good morning,",
      name,
      date,
      images = DEFAULT_IMAGES,
      imageVariant: controlledVariant,
      defaultImageVariant,
      classNames,
      className,
      ...props
    },
    ref,
  ) {
    // Uncontrolled banners pick a random artwork once per mount, so the same
    // user lands on a fresh image each visit; defaultImageVariant pins it.
    const [randomVariant] = useState(() =>
      Math.floor(Math.random() * Math.max(images.length, 1)),
    );

    const activeIndex =
      controlledVariant ?? defaultImageVariant ?? randomVariant;

    const safeIndex = useMemo(() => {
      if (images.length === 0) return 0;

      return Math.min(Math.max(activeIndex, 0), images.length - 1);
    }, [activeIndex, images.length]);

    const activeImage = images[safeIndex];

    return (
      <section
        ref={ref}
        className={cn("nova-hero-banner", classNames?.root, className)}
        {...props}
      >
        {activeImage ? (
          <img
            className={cn("nova-hero-banner__image", classNames?.image)}
            src={activeImage.src}
            alt={activeImage.alt ?? ""}
            aria-hidden={activeImage.alt ? undefined : true}
          />
        ) : null}
        <div className="nova-hero-banner__scrim" aria-hidden />
        <div className={cn("nova-hero-banner__content", classNames?.content)}>
          <div className={cn("nova-hero-banner__text", classNames?.text)}>
            <div>
              <div
                className={cn(
                  "nova-hero-banner__greeting",
                  classNames?.greeting,
                )}
              >
                {greeting}
              </div>

              <div className={cn("nova-hero-banner__name", classNames?.name)}>
                {name}
              </div>
            </div>
            <div className={cn("nova-hero-banner__date", classNames?.date)}>
              {date ?? todayLabel()}
            </div>
          </div>
        </div>
      </section>
    );
  },
);
