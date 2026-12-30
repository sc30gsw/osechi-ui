import { createEffect } from "solid-js";

const pressesItself = "a[href], button, input, select, summary, textarea, [contenteditable]";

export function createTooltipPress(
  target: () => HTMLElement | undefined,
  listens: () => boolean,
  pressed: () => void,
): void {
  createEffect(
    () => (listens() ? target() : undefined),
    (element) => {
      if (element === undefined) return;
      const heard = new AbortController();
      const { signal } = heard;
      const isOnUs = (event: KeyboardEvent) =>
        !event.defaultPrevented && event.target === element && !element.matches(pressesItself);
      let spaceIsDown = false;
      element.addEventListener("click", pressed, { signal });
      element.addEventListener(
        "keydown",
        (event) => {
          if (!isOnUs(event) || event.repeat) return;
          if (event.key === "Enter") pressed();
          if (event.key !== " ") return;
          event.preventDefault();
          spaceIsDown = true;
        },
        { signal },
      );
      element.addEventListener(
        "keyup",
        (event) => {
          if (event.key !== " " || !spaceIsDown) return;
          spaceIsDown = false;
          if (isOnUs(event)) pressed();
        },
        { signal },
      );
      return () => heard.abort();
    },
  );
}
