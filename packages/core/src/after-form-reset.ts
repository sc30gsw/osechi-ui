import { onCleanup, onSettled } from "solid-js";

export function afterFormReset(
  element: () => Element | undefined,
  formOf: () => HTMLFormElement | null | undefined,
  run: () => void,
): void {
  const gone = new AbortController();
  onSettled(() => {
    element()
      ?.getRootNode()
      .addEventListener(
        "reset",
        ({ target }) => {
          if (target === formOf()) setTimeout(run);
        },
        { capture: true, signal: gone.signal },
      );
  });
  onCleanup(() => gone.abort());
}
