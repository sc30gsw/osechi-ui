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

function heightOfText(area: HTMLTextAreaElement): number {
  const style = getComputedStyle(area);
  const copy = document.createElement("textarea");
  for (const name of style) copy.style.setProperty(name, style.getPropertyValue(name));
  for (const [name, value] of Object.entries(hiddenCopy)) {
    copy.style.setProperty(name, value, "important");
  }
  copy.value = area.value || area.placeholder || "x";
  document.body.append(copy);
  const text = copy.scrollHeight - copy.clientHeight;
  const height = style.boxSizing === "border-box" ? text + copy.offsetHeight : text;
  copy.remove();
  return height;
}

export function createTextFit(follows: () => boolean, value: () => unknown) {
  let element: HTMLTextAreaElement | undefined;
  let written: number | undefined;
  const [area, setArea] = createSignal<HTMLTextAreaElement>();
  const size = createElementSize<HTMLTextAreaElement>();
  onSettled(() => {
    const sizedByCss = globalThis.CSS?.supports("field-sizing", "content") ?? true;
    if (sizedByCss || element === undefined) return;
    setArea(element);
    size.ref(element);
  });
  const measured = createMemo(() => (follows() ? area() : undefined));

  const fit = () => {
    const current = untrack(measured);
    if (current === undefined) return;
    const height = heightOfText(current);
    if (height === written) return;
    written = height;
    current.style.height = `${height}px`;
  };

  createEffect(measured, (current) => {
    if (current === undefined) return;
    const listening = new AbortController();
    const { signal } = listening;
    current.addEventListener("input", fit, { signal });
    document.fonts.addEventListener("loadingdone", fit, { signal });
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
