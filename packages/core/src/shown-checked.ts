import { createEffect, createSignal, latest, onSettled } from "solid-js";

export function createShownChecked(
  held: () => boolean | undefined,
  defaultChecked: () => boolean | undefined,
) {
  let input: HTMLInputElement | undefined;
  const [seen, setSeen] = createSignal<boolean>();
  const read = () => {
    if (input !== undefined) setSeen(input.checked);
  };
  createEffect(defaultChecked, read);
  onSettled(() => {
    const page = input?.getRootNode();
    const readAfterAReset = ({ target }: Event) => {
      if (target === input?.form) setTimeout(read);
    };
    page?.addEventListener("reset", readAfterAReset, true);
    return () => page?.removeEventListener("reset", readAfterAReset, true);
  });
  return {
    ref: (element: HTMLInputElement) => {
      input = element;
    },
    shown: () => latest(() => seen() ?? held() ?? defaultChecked()) === true,
    read,
  };
}
