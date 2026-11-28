import { UserIcon } from "@phosphor-icons/react/ssr";
import { z } from "zod";
import { forwardRef, useState } from "react";
import type { AvatarProps, AvatarSize } from "../../types/avatar";
import { cn } from "../../utils/cn";
import "./styles/avatar.css";

/* A bracketed aside ("(system)", "[bot]") is a label, not part of the name. */
const BRACKETED = /\([^)]*\)|\[[^\]]*\]|\{[^}]*\}/g;

/* A word is a run of letters; an apostrophe inside it ("O'Brien") keeps it
   whole, while spaces, hyphens, digits and punctuation separate words. */
const WORD = /\p{L}[\p{L}\p{M}'\u2019]*/gu;

function words(text: string): string[] {
  return text.match(WORD) ?? [];
}

/* The first letter with any marks that sit on it, so an accent the source
   did not compose still travels with its letter. A Thai or Lao vowel written
   before its consonant (ใ in "ใจดี") is skipped, so the initial is the
   consonant the word starts with when spoken. */
function firstLetter(word: string): string {
  return word.match(/^\p{Logical_Order_Exception}*(\p{L}\p{M}*)/u)?.[1] ?? "";
}

/* One letter per initial, however it uppercases: "ß" becomes "SS" and "ǆ"
   becomes the single "Ǆ" that draws two letters, so only the first letter of
   the compatibility form is kept, with its marks. */
function initial(word: string): string {
  const upper = firstLetter(word).toUpperCase().normalize("NFKC");

  return upper.match(/^\p{L}\p{M}*/u)?.[0] ?? "";
}

/* Arabic-script letters join to their neighbours, so two initials would draw
   as one joined word; a zero-width non-joiner keeps them as two letters. */
const JOINING_SCRIPT = /\p{Script=Arabic}|\p{Script=Syriac}|\p{Script=Nko}/u;

function nameToInitials(name: string): string {
  // NFC first: a decomposed "É" (macOS file names, some pasted text) is two
  // code points until composed.
  const composed = name.normalize("NFC");
  const outside = words(composed.replace(BRACKETED, " "));
  const parts = outside.length > 0 ? outside : words(composed);

  if (parts.length === 0) return "";

  if (parts.length === 1) return initial(parts[0]);

  const first = initial(parts[0]);
  const last = initial(parts[parts.length - 1]);
  const joiner = JOINING_SCRIPT.test(first) && JOINING_SCRIPT.test(last) ? "‌" : "";

  return first + joiner + last;
}

/* Only a numeric `size` needs this: the named sizes carry a class and are sized
   from the text tokens in avatar.css, so they follow the accessibility scale.
   `--nova-avatar-initials-size` lets a context restyle it together with
   `--nova-avatar-size`; unset, the value is exactly the computed one. */
function scaledInitialsSize(px: number): string {
  const base = Math.round(px * 0.38);

  return `var(--nova-avatar-initials-size, min(calc(${base}px * var(--nova-text-scale, 1)), 42cqmin))`;
}

function resolveSize(size: AvatarProps["size"]): number {
  const numeric = z.number().safeParse(size);

  if (numeric.success) return numeric.data;

  return sizeMap[z.enum(["xs", "sm", "md", "lg"]).parse(size ?? "md")];
}

const sizeMap: Record<AvatarSize, number> = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
};

export const Avatar = /* @__PURE__ */ forwardRef<HTMLDivElement, AvatarProps>(function Avatar(
  { name, src, size = "md", background, backgroundVar, className, classNames, ...props },
  ref,
) {
  // API data often arrives as `user?.name`; a missing name shows the icon.
  const label = (name ?? "").trim();
  const initials = nameToInitials(label);
  const dimension = resolveSize(size);
  const namedSize = z.enum(["xs", "sm", "md", "lg"]).safeParse(size);
  const [imgError, setImgError] = useState(false);

  // No background prop: the flat `--nova-avatar-bg` fill from avatar.css applies.
  const resolvedBackground =
    background ?? (backgroundVar ? `var(${backgroundVar}, var(--nova-avatar-bg))` : undefined);

  const showsImage = Boolean(src) && !imgError;

  return (
    <div
      ref={ref}
      /* Initials and the icon are read as the person's name, as the image is
         through its alt text; letter by letter they say nothing. */
      role={!showsImage && label ? "img" : undefined}
      aria-label={!showsImage && label ? label : undefined}
      className={cn(
        "nova-avatar",
        namedSize.success && `nova-avatar--${namedSize.data}`,
        classNames?.root,
        className,
      )}
      style={{
        // A context (e.g. the header profile trigger) can resize the avatar
        // from CSS; unset, this is the `size` prop as before.
        width: `var(--nova-avatar-size, ${dimension}px)`,
        height: `var(--nova-avatar-size, ${dimension}px)`,
      }}
      {...props}
    >
      {showsImage ? (
        <img
          className={cn("nova-avatar__image", classNames?.image)}
          src={src}
          alt={label}
          onError={() => setImgError(true)}
        />
      ) : (
        <span
          className={cn("nova-avatar__initials", classNames?.initials)}
          style={{
            background: resolvedBackground,
            ...(!namedSize.success
              ? { fontSize: scaledInitialsSize(dimension) }
              : null),
          }}
        >
          {/* No letter to show ("", "123", an emoji): the person icon, never a blank circle. */}
          {initials || (
            <UserIcon
              className="nova-avatar__icon"
              size="55%"
              weight="bold"
              aria-hidden
            />
          )}
        </span>
      )}
    </div>
  );
});
