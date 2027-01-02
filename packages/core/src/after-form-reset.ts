import { onCleanup, onSettled } from "solid-js";

export function afterFormReset(
  element: () => Element | undefined,
  formOf: () => HTMLFormElement | null | undefined,
  run: () => void,
): void {
  const gone = new AbortController();
  const readAfterTheReset = (event: Event) => {
    if (event.target !== formOf()) return;
    setTimeout(() => {
      if (!event.defaultPrevented && !gone.signal.aborted) run();
    });
  };
  onSettled(() => {
    for (const root of new Set([document, element()?.getRootNode()])) {
      root?.addEventListener("reset", readAfterTheReset, { capture: true, signal: gone.signal });
    }
  });
  onCleanup(() => gone.abort());
}
