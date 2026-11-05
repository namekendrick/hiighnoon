import { useEffect, useRef } from "react";

/**
 * A ref for the panel under the question, which takes focus as it opens and
 * scrolls up into view when it's above the screen, as it is wherever the list
 * of players sits below it.
 *
 * @returns {import("react").RefObject<HTMLDivElement | null>}
 */
export function usePanelFocus() {
  const panel = useRef(/** @type {HTMLDivElement | null} */ (null));

  useEffect(() => {
    const element = panel.current;
    if (!element) return;

    element.focus({ preventScroll: true });
    element.scrollIntoView({
      block: element.getBoundingClientRect().top < 0 ? "start" : "nearest",
    });
  }, []);

  return panel;
}
