type Span = { readonly left: number; readonly right: number };

function stepIntoTheClear(item: Span, container: Span, covered: number): number {
  const beforeStart = item.left - (container.left + covered);
  const pastEnd = item.right - (container.right - covered);
  if (beforeStart < 0) return beforeStart;
  return Math.max(0, Math.min(pastEnd, beforeStart));
}

export function scrollIntoTheClear(
  container: HTMLElement,
  item: Element,
  control: HTMLElement | undefined,
): void {
  const left = stepIntoTheClear(
    item.getBoundingClientRect(),
    container.getBoundingClientRect(),
    control?.offsetWidth ?? 0,
  );
  if (left !== 0) container.scrollBy({ left });
}

export const readsRightToLeft = (element: Element) => getComputedStyle(element).direction === "rtl";
