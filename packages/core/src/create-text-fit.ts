import { createElementSize, createMutationObserverTarget } from "@osechi/primitives";
import { createEffect, createMemo, createSignal, onSettled, untrack } from "solid-js";

const hiddenCopy = {
  display: "block",
  height: "0",
  "max-height": "none",
  "min-height": "0",
  overflow: "hidden",
  position: "fixed",
  visibility: "hidden",
};

const probe = {
  "border-width": "0",
  "box-sizing": "border-box",
  "field-sizing": "content",
  height: "auto",
  "max-height": "none",
  "min-height": "0",
  padding: "0",
  position: "fixed",
  visibility: "hidden",
};

function leavesRoomAroundAPlaceholder(): boolean {
  const area = document.createElement("textarea");
  area.placeholder = "x\nx\nx\nx";
  for (const [name, value] of Object.entries(probe)) area.style.setProperty(name, value);
  document.body.append(area);
  const text = area.offsetHeight;
  area.style.paddingBottom = "1px";
  const fits = area.offsetHeight > text;
  area.remove();
  return fits;
}

function heightOfText(area: HTMLTextAreaElement, text: string): number {
  const style = getComputedStyle(area);
  const copy = document.createElement("textarea");
  for (const name of style) copy.style.setProperty(name, style.getPropertyValue(name));
  for (const [name, value] of Object.entries(hiddenCopy)) {
    copy.style.setProperty(name, value, "important");
  }
  copy.value = text;
  document.body.append(copy);
  const content = copy.scrollHeight - copy.clientHeight;
  const height = style.boxSizing === "border-box" ? content + copy.offsetHeight : content;
  copy.remove();
  return height;
}

function heightOfPlaceholder(area: HTMLTextAreaElement): number | undefined {
  if (area.value !== "") return undefined;
  const height = heightOfText(area, area.placeholder);
  return height > heightOfText(area, "x") ? height : undefined;
}

export function createTextFit(
  follows: () => boolean,
  value: () => unknown,
  placeholder: () => unknown,
) {
  let element: HTMLTextAreaElement | undefined;
  let written: number | undefined;
  const [area, setArea] = createSignal<HTMLTextAreaElement>();
  const size = createElementSize<HTMLTextAreaElement>();
  let sizesText = true;
  onSettled(() => {
    sizesText = globalThis.CSS?.supports("field-sizing", "content") ?? true;
    if (element !== undefined) setArea(element);
  });
  const measured = createMemo(() => {
    const current = follows() ? area() : undefined;
    if (current === undefined || !sizesText) return current;
    return placeholder() && !leavesRoomAroundAPlaceholder() ? current : undefined;
  });

  const fit = () => {
    const current = untrack(measured);
    if (current === undefined) return;
    const height = sizesText
      ? heightOfPlaceholder(current)
      : heightOfText(current, current.value || current.placeholder || "x");
    if (height === written) return;
    written = height;
    current.style.height = height === undefined ? "" : `${height}px`;
  };

  createEffect(measured, (current) => {
    if (current === undefined) return;
    size.ref(current);
    const listening = new AbortController();
    const { signal } = listening;
    current.addEventListener("input", fit, { signal });
    document.addEventListener(
      "reset",
      ({ target }) => {
        if (target === current.form) requestAnimationFrame(fit);
      },
      { signal },
    );
    return () => {
      listening.abort();
      current.style.removeProperty("height");
      written = undefined;
    };
  });
  createEffect(() => [measured(), value(), size.width()], fit);
  createEffect(measured, (current) => {
    if (current === undefined) return;
    const listening = new AbortController();
    const { signal } = listening;
    const fitWithFonts = async () => {
      await document.fonts.ready;
      if (!signal.aborted) fit();
    };
    if (document.fonts.status === "loading") void fitWithFonts();
    document.fonts.addEventListener("loading", fitWithFonts, { signal });
    return () => listening.abort();
  });
  createMutationObserverTarget(
    fit,
    { attributes: true, characterData: true, childList: true, subtree: true },
    measured,
  );
  createMutationObserverTarget(
    fit,
    { attributes: true, childList: true },
    () => measured()?.parentElement,
  );

  return (textarea: HTMLTextAreaElement) => {
    element = textarea;
  };
}
