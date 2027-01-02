import { shown, warnInTheBrowserDuringDevelopment } from "#/src/development-warning.ts";

function makeFocusable(element: HTMLElement): void {
  const { outline } = element.style;
  const until = new AbortController();
  element.tabIndex = -1;
  element.style.outline = "none";
  element.addEventListener(
    "blur",
    () => {
      if (document.activeElement === element) return;
      until.abort();
      element.removeAttribute("tabindex");
      element.style.outline = outline;
    },
    { signal: until.signal },
  );
}

const takesFocus = (element: HTMLElement) => {
  element.focus({ preventScroll: true });
  return document.activeElement === element;
};

export function skipTo(id: string, event: MouseEvent): void {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const element = document.getElementById(id);
  if (element === null) {
    warnInTheBrowserDuringDevelopment(
      () => `SkipLink found no element with the id ${shown(id)}, so the focus stays on it.`,
    );
    return;
  }
  event.preventDefault();
  if (!takesFocus(element)) {
    makeFocusable(element);
    element.focus({ preventScroll: true });
  }
  element.scrollIntoView();
}
