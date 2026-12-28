import { createEffect, onSettled, untrack } from "solid-js";

type TimeHeld = { readonly value?: unknown; readonly defaultValue?: unknown };

export function createEmptyMark(props: TimeHeld) {
  let watched: HTMLInputElement | undefined;
  const mark = () => {
    watched?.toggleAttribute("data-empty", !watched.value);
  };
  createEffect(() => props.value, mark);
  onSettled(() => {
    if (watched === undefined) return;
    const input = watched;
    const listening = new AbortController();
    const { signal } = listening;
    const markOnceApplied = () => {
      setTimeout(mark);
    };
    input.addEventListener("input", markOnceApplied, { signal });
    input.addEventListener("change", markOnceApplied, { signal });
    input.getRootNode().addEventListener(
      "reset",
      ({ target }) => {
        if (target === input.form) markOnceApplied();
      },
      { capture: true, signal },
    );
    return () => listening.abort();
  });
  const watch = (input: HTMLInputElement) => {
    watched = input;
  };
  return { startsEmpty: untrack(() => !(props.value ?? props.defaultValue)), watch };
}
