import { forwardRef, useMemo, useSyncExternalStore } from "react";
import type { RichTextContentProps } from "../../types/textarea";
import { cn } from "../../utils/cn";
import { sanitizeRichText } from "./richTextHtml";
import "./styles/rich-text.css";

const noSubscription = () => () => {};

/**
 * Shows HTML written by `Textarea richText`, reduced to its headings, emphasis and lists before it renders.
 * The cleaning needs a DOM, so under server rendering the markup arrives after hydration: the server
 * and the first client pass both render the empty container, and React never sees a mismatch.
 */
export const RichTextContent = /* @__PURE__ */ forwardRef<HTMLDivElement, RichTextContentProps>(function RichTextContent(
  { html, classNames, className },
  ref,
) {
  const hydrated = useSyncExternalStore(noSubscription, () => true, () => false);
  const safe = useMemo(() => (hydrated ? sanitizeRichText(html) : ""), [hydrated, html]);

  return (
    <div
      ref={ref}
      className={cn("nova-rich-text-content", classNames?.root, className)}
      // The markup is rebuilt from an allow-list of tags with no attributes, so it carries no script or link.
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
});
