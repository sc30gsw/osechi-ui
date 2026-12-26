import { createEffect, createMemo, latest, untrack } from "solid-js";

export function createHeldChecked(held: () => boolean | undefined) {
  let input: HTMLInputElement | undefined;
  const checked = createMemo(held, { equals: false });
  const show = (next: boolean | undefined) => {
    if (input !== undefined && next !== undefined) input.checked = next;
  };
  createEffect(checked, show);
  return {
    ref: (element: HTMLInputElement) => {
      input = element;
    },
    showAfterTheEvent: () => {
      setTimeout(() => show(untrack(() => latest(checked))));
    },
  };
}
