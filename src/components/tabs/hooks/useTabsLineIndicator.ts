import {
  useCallback,
  useLayoutEffect,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";

interface TabsLineIndicatorState {
  style: CSSProperties;
  visible: boolean;
}

const hiddenStyle: CSSProperties = {
  ["--nova-tabs-indicator-offset"]: "0px",
  ["--nova-tabs-indicator-size"]: "0px",
  ["--nova-tabs-indicator-cross-offset"]: "0px",
  ["--nova-tabs-indicator-cross-size"]: "0px",
};

export function useTabsLineIndicator(
  listRef: RefObject<HTMLDivElement | null>,
  enabled: boolean,
): TabsLineIndicatorState {
  const [state, setState] = useState<TabsLineIndicatorState>({
    style: hiddenStyle,
    visible: false,
  });

  const updateIndicator = useCallback(() => {
    const list = listRef.current;

    if (!enabled || !list) {
      setState({ style: hiddenStyle, visible: false });

      return;
    }

    const activeTrigger = list.querySelector<HTMLElement>(
      '.nova-tabs__trigger[data-state="active"]',
    );

    if (!activeTrigger) {
      setState({ style: hiddenStyle, visible: false });

      return;
    }

    const orientation =
      list.getAttribute("data-orientation") === "vertical"
        ? "vertical"
        : "horizontal";

    const listRect = list.getBoundingClientRect();
    const triggerRect = activeTrigger.getBoundingClientRect();
    // Bounding rects include ancestor transforms, such as a popover's opening
    // scale, but the indicator is laid out in untransformed pixels. Dividing by
    // the list's own scale keeps a mid-animation measurement correct afterwards.
    const scaleX = list.offsetWidth > 0 ? listRect.width / list.offsetWidth : 1;
    const scaleY = list.offsetHeight > 0 ? listRect.height / list.offsetHeight : 1;
    const left = (triggerRect.left - listRect.left) / scaleX;
    const top = (triggerRect.top - listRect.top) / scaleY;
    const width = triggerRect.width / scaleX;
    const height = triggerRect.height / scaleY;

    if (orientation === "vertical") {
      setState({
        visible: true,
        style: {
          ["--nova-tabs-indicator-offset"]: `${top + list.scrollTop}px`,
          ["--nova-tabs-indicator-size"]: `${height}px`,
          ["--nova-tabs-indicator-cross-offset"]: `${left}px`,
          ["--nova-tabs-indicator-cross-size"]: `${width}px`,
        },
      });

      return;
    }

    setState({
      visible: true,
      style: {
        ["--nova-tabs-indicator-offset"]: `${left + list.scrollLeft}px`,
        ["--nova-tabs-indicator-size"]: `${width}px`,
        ["--nova-tabs-indicator-cross-offset"]: `${top}px`,
        ["--nova-tabs-indicator-cross-size"]: `${height}px`,
      },
    });
  }, [enabled, listRef]);

  useLayoutEffect(() => {
    if (!enabled) {
      return;
    }

    updateIndicator();

    const list = listRef.current;

    if (!list) {
      return;
    }

    let disconnectResizeObserver: (() => void) | undefined;

    if (typeof ResizeObserver !== "undefined") {
      const resizeObserver = new ResizeObserver(updateIndicator);
      resizeObserver.observe(list);

      for (const trigger of list.querySelectorAll(".nova-tabs__trigger")) {
        resizeObserver.observe(trigger);
      }

      disconnectResizeObserver = () => resizeObserver.disconnect();
    }

    const mutationObserver = new MutationObserver(updateIndicator);
    mutationObserver.observe(list, {
      attributes: true,
      attributeFilter: ["data-state"],
      subtree: true,
      childList: true,
    });

    // An ancestor's opening animation changes no layout size, so no observer
    // fires when it settles; remeasure once it does.
    const remeasureIfAncestor = (event: Event) => {
      if (event.target instanceof Node && event.target.contains(list)) {
        updateIndicator();
      }
    };

    window.addEventListener("resize", updateIndicator);
    document.addEventListener("animationend", remeasureIfAncestor, true);
    document.addEventListener("transitionend", remeasureIfAncestor, true);

    return () => {
      disconnectResizeObserver?.();
      mutationObserver.disconnect();
      window.removeEventListener("resize", updateIndicator);
      document.removeEventListener("animationend", remeasureIfAncestor, true);
      document.removeEventListener("transitionend", remeasureIfAncestor, true);
    };
  }, [enabled, listRef, updateIndicator]);

  return state;
}
