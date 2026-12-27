import { createEffect, createSignal, latest, onCleanup } from "solid-js";
import { createHeldChecked } from "#/src/held-checked.ts";

export function createShownChecked(
  held: () => boolean | undefined,
  defaultChecked: () => boolean | undefined,
  isReadOnly: () => boolean | undefined,
) {
  let input: HTMLInputElement | undefined;
  const gone = new AbortController();
  const [seen, setSeen] = createSignal<boolean>();
  const readAfterTheReset = ({ target }: Event) => {
    if (target === input?.form) setTimeout(read);
  };
  const read = () => {
    if (input === undefined) return;
    setSeen(input.checked);
    input
      .getRootNode()
      .addEventListener("reset", readAfterTheReset, { capture: true, signal: gone.signal });
  };
  const { ref, showAfterTheEvent } = createHeldChecked(held, isReadOnly, read);
  createEffect(defaultChecked, read);
  onCleanup(() => gone.abort());
  return {
    ref: (element: HTMLInputElement) => {
      input = element;
      ref(element);
    },
    shown: () => latest(() => seen() ?? held() ?? defaultChecked()) === true,
    showAfterTheEvent: () => {
      read();
      showAfterTheEvent();
    },
  };
}
