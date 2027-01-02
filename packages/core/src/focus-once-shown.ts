import { isShown } from "#/src/step-over-disabled.ts";

export function focusOnceShown(
  list: HTMLElement,
  target: HTMLElement | undefined,
  find: () => HTMLElement | undefined,
): () => void {
  let from = document.activeElement;
  let focused: HTMLElement | undefined;
  const mayFocus = () => {
    const { activeElement } = document;
    const isLost = activeElement === document.body && from?.isConnected === false;
    return activeElement === from || activeElement === target || isLost;
  };
  const focusFound = () => {
    const found = find();
    found?.focus({ preventScroll: true });
    if (found === undefined || document.activeElement !== found) return;
    requestAnimationFrame(() => {
      if (document.activeElement === found) found.scrollIntoView({ block: "nearest" });
    });
    from = document.body;
    focused = found;
  };
  const stop = () => {
    items.disconnect();
    size.disconnect();
    list.removeEventListener("focusout", left);
  };
  const left = () =>
    queueMicrotask(() => {
      if (focused === undefined || document.activeElement === focused) return;
      if (focused.isConnected && isShown(focused)) stop();
    });
  const changed = () => {
    if (focused !== undefined && document.activeElement === focused) return;
    if (mayFocus()) focusFound();
    else stop();
  };
  const items = new MutationObserver(changed);
  const size = new ResizeObserver(changed);
  focusFound();
  items.observe(list, { childList: true, subtree: true });
  size.observe(list);
  list.addEventListener("focusout", left);
  return stop;
}
