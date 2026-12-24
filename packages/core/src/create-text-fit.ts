import { createEffect, createMemo, createSignal, flush, onSettled } from "solid-js";

function lookOf(area: HTMLTextAreaElement): string {
  const { style } = document.createElement("textarea");
  style.cssText = area.style.cssText;
  style.height = "";
  style.width = "";
  return style.cssText;
}

export function createTextFit(follows: () => boolean) {
  let element: HTMLTextAreaElement | undefined;
  const [area, setArea] = createSignal<HTMLTextAreaElement>();
  const [refitting, setRefitting] = createSignal(false);
  onSettled(() => {
    const sizedByCss = globalThis.CSS?.supports("field-sizing", "content") ?? true;
    if (!sizedByCss) setArea(element);
  });
  const measured = createMemo(() => (follows() ? area() : undefined));

  createEffect(measured, (measuredArea) => {
    if (measuredArea === undefined) return;
    let look = lookOf(measuredArea);
    const refit = () => {
      setRefitting(true);
      flush();
      setRefitting(false);
      flush();
      look = lookOf(measuredArea);
      observer.takeRecords();
    };
    const observer = new MutationObserver((records) => {
      const onlyItsSize =
        records.every(
          ({ target, attributeName }) => target === measuredArea && attributeName === "style",
        ) && look === lookOf(measuredArea);
      if (!onlyItsSize) refit();
    });
    observer.observe(measuredArea, { attributes: true });
    if (measuredArea.parentElement !== null) {
      observer.observe(measuredArea.parentElement, { attributes: true, childList: true });
    }
    document.fonts.addEventListener("loadingdone", refit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", refit);
    };
  });

  return {
    ref: (textarea: HTMLTextAreaElement) => {
      element = textarea;
    },
    autoResize: () => follows() && !refitting(),
    isMeasured: () => measured() !== undefined,
  };
}
