import { createElementSize, createMutationObserverTarget } from "@osechi/primitives";
import { createEffect, createMemo, createSignal, onSettled, untrack } from "solid-js";
import { textPutBack } from "#/src/create-held-text.ts";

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

const placeholderRoom = new WeakMap<Document, boolean>();

function leavesRoomAroundAPlaceholder(): boolean | undefined {
  const known = placeholderRoom.get(document);
  if (known !== undefined) return known;
  const area = document.createElement("textarea");
  area.placeholder = "x\nx\nx\nx";
  for (const [name, value] of Object.entries(probe)) area.style.setProperty(name, value);
  document.body.append(area);
  const text = area.offsetHeight;
  area.style.paddingBottom = "1px";
  const leavesRoom = area.offsetHeight > text;
  area.remove();
  if (text === 0) return undefined;
  placeholderRoom.set(document, leavesRoom);
  return leavesRoom;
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

export function createTextFit(
  follows: () => boolean,
  value: () => unknown,
  placeholder: () => unknown,
) {
  let element: HTMLTextAreaElement | undefined;
  let written: number | undefined;
  const [area, setArea] = createSignal<HTMLTextAreaElement | undefined>(undefined, {
    ownedWrite: true,
  });
  const size = createElementSize<HTMLTextAreaElement>();
  let sizesText = true;
  let settled = false;
  onSettled(() => {
    sizesText = globalThis.CSS?.supports("field-sizing", "content") ?? true;
    settled = true;
    if (element !== undefined) setArea(element);
  });
  const measured = createMemo(() => {
    const current = follows() ? area() : undefined;
    if (current === undefined || !sizesText) return current;
    return placeholder() && leavesRoomAroundAPlaceholder() !== true ? current : undefined;
  });

  const heightProperty = () => (sizesText ? "--input-placeholder-height" : "height");

  const fit = () => {
    const current = untrack(measured);
    if (current === undefined || (sizesText && leavesRoomAroundAPlaceholder() !== false)) return;
    const text = sizesText ? current.placeholder : current.value || current.placeholder || "x";
    const height = heightOfText(current, text);
    if (height === written) return;
    written = height;
    current.style.setProperty(heightProperty(), `${height}px`);
  };

  createEffect(measured, (current) => {
    if (current === undefined) return;
    size.ref(current);
    const listening = new AbortController();
    const { signal } = listening;
    current.addEventListener("input", fit, { signal });
    current.addEventListener(textPutBack, fit, { signal });
    document.addEventListener(
      "reset",
      ({ target }) => {
        if (target === current.form) requestAnimationFrame(fit);
      },
      { signal },
    );
    return () => {
      listening.abort();
      current.style.removeProperty(heightProperty());
      written = undefined;
    };
  });
  createEffect(() => [measured(), value(), size.width()], fit);
  createEffect(measured, (current) => {
    const fonts = (document as Partial<Document>).fonts;
    if (current === undefined || fonts === undefined) return;
    const listening = new AbortController();
    const { signal } = listening;
    const fitWithFonts = async () => {
      await fonts.ready;
      if (!signal.aborted) fit();
    };
    if (fonts.status === "loading") void fitWithFonts();
    fonts.addEventListener("loading", fitWithFonts, { signal });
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
    if (settled) setArea(textarea);
  };
}
