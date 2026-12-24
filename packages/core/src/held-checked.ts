import { createEffect } from "solid-js";

export function createHeldChecked(held: () => boolean | undefined) {
  let input: HTMLInputElement | undefined;
  let checked: boolean | undefined;
  const show = () => {
    if (input !== undefined && checked !== undefined) input.checked = checked;
  };
  createEffect(held, (next) => {
    checked = next;
    show();
    return () => {
      checked = undefined;
    };
  });
  return {
    ref: (element: HTMLInputElement) => {
      input = element;
    },
    showAfterTheEvent: () => {
      setTimeout(show);
    },
  };
}
