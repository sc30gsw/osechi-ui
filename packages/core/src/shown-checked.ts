import { createSignal, latest, onSettled } from "solid-js";

export function createShownChecked(
  held: () => boolean | undefined,
  defaultChecked: boolean | undefined,
) {
  let input: HTMLInputElement | undefined;
  const [own, setOwn] = createSignal(defaultChecked === true);
  const read = () => {
    if (input !== undefined) setOwn(input.checked);
  };
  onSettled(() => {
    read();
    const readAfterAReset = ({ target }: Event) => {
      if (target === input?.form) setTimeout(read);
    };
    document.addEventListener("reset", readAfterAReset);
    return () => document.removeEventListener("reset", readAfterAReset);
  });
  return {
    ref: (element: HTMLInputElement) => {
      input = element;
    },
    shown: () => latest(() => held() ?? own()),
    read,
  };
}
