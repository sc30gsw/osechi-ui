import { isShown } from "#/src/step-over-disabled.ts";

export function focusOnceShown(
  list: HTMLElement,
  target: HTMLElement | undefined,
  find: () => HTMLElement | undefined,
): () => void {
  let from = document.activeElement;
  let focused: HTMLElement | undefined;
  const focusFound = () => {
    const found = find();
    found?.focus();
    if (found === undefined || document.activeElement !== found) return;
    from = found;
    focused = found;
  };
  const stop = () => {
    items.disconnect();
    size.disconnect();
  };
  const changed = () => {
    const isLost = focused !== undefined && !(focused.isConnected && isShown(focused));
    if (isLost) {
      const isStillFocused = document.activeElement === focused;
      from = document.body;
      focused = undefined;
      if (isStillFocused) return;
    }
    const { activeElement } = document;
    if (activeElement !== from && activeElement !== target) return stop();
    if (focused === undefined) focusFound();
  };
  const items = new MutationObserver(changed);
  const size = new ResizeObserver(changed);
  focusFound();
  items.observe(list, { childList: true, subtree: true });
  size.observe(list);
  return stop;
}
