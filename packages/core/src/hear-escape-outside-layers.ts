const keepsItsEscape = [
  '[data-osechi-stop-propagation="true"]',
  '[aria-modal="true"]',
  '[data-slot="dialog-content"]',
  '[data-slot="popover-content"]',
  '[role="treeitem"][data-dragging]',
].join();

const isKept = (on: EventTarget) => on instanceof Element && on.matches(keepsItsEscape);

export function hearEscapeOutsideLayers(pressed: () => void): () => void {
  const heard = new AbortController();
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || event.isComposing || event.defaultPrevented) return;
      if (event.composedPath().some(isKept)) return;
      setTimeout(() => {
        if (!heard.signal.aborted) pressed();
      });
    },
    { capture: true, signal: heard.signal },
  );
  return () => heard.abort();
}
