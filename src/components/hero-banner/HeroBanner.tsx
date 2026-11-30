import { forwardRef, useMemo, useState } from "react";
import type { HeroBannerImage, HeroBannerProps } from "../../types/hero-banner";
import { cn } from "../../utils/cn";
import "./styles/hero-banner.css";

const DEFAULT_IMAGES: HeroBannerImage[] = [];

function todayLabel(): string {
  return new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

/**
 * Edge-to-edge dashboard hero: greeting, name, current date, and optional
 * artwork from `images` selected by variant index. No artwork is bundled.
 * All text is props; the date defaults to today.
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
