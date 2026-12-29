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
        (event) => {
          if (event.target !== formOf()) return;
          setTimeout(() => {
            if (!event.defaultPrevented && !gone.signal.aborted) run();
          });
        },
        { capture: true, signal: gone.signal },
      );
  });
  onCleanup(() => gone.abort());
}
