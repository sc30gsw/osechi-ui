import { isEscapeAnswered } from "#/src/modal-escape.ts";

const keepsItsEscape = [
  '[data-osechi-stop-propagation="true"]',
  '[aria-modal="true"]',
  '[data-slot="dialog-content"]',
  '[data-slot="popover-content"]',
].join();

export function hearUnansweredEscape(pressed: () => void): () => void {
  const heard = new AbortController();
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || event.isComposing) return;
      if (event.target instanceof Element && event.target.closest(keepsItsEscape)) return;
      setTimeout(() => {
        if (!heard.signal.aborted && !event.defaultPrevented && !isEscapeAnswered(event)) pressed();
      });
    },
    { capture: true, signal: heard.signal },
  );
  return () => heard.abort();
}
