const stickyPart = (content: HTMLElement, part: "header" | "footer") =>
  content.querySelector<HTMLElement>(`${part}[data-sticky]`);

const roomForFocusRing = 4;

function scrollerOf(part: HTMLElement, content: HTMLElement): HTMLElement {
  let scroller = part.parentElement ?? content;
  while (scroller !== content && !/auto|scroll/.test(getComputedStyle(scroller).overflowY)) {
    scroller = scroller.parentElement ?? content;
  }
  return scroller;
}

function hiddenLengthOf(
  focused: Element,
  header: HTMLElement | null,
  footer: HTMLElement | null,
): number {
  const { top, bottom } = focused.getBoundingClientRect();
  const above = (header?.getBoundingClientRect().bottom ?? -Infinity) + roomForFocusRing - top;
  const below = bottom + roomForFocusRing - (footer?.getBoundingClientRect().top ?? Infinity);
  if (above > 0) return -above;
  return Math.max(0, Math.min(below, -above));
}

/** Scrolls a control that Tab moves the focus to out from under the header and the footer that stay in view. */
export function keepFocusClear(content: HTMLElement): void {
  content.addEventListener("keydown", (event) => {
    if (event.key !== "Tab") return;
    requestAnimationFrame(() => {
      const focused = document.activeElement;
      const header = stickyPart(content, "header");
      const footer = stickyPart(content, "footer");
      const part = header ?? footer;
      if (part === null || focused === null || !content.contains(focused)) return;
      if (header?.contains(focused) === true || footer?.contains(focused) === true) return;
      const top = hiddenLengthOf(focused, header, footer);
      if (top !== 0) scrollerOf(part, content).scrollBy({ top, behavior: "instant" });
    });
  });
}
