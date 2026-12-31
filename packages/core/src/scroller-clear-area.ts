type Span = { readonly left: number; readonly right: number };

export function stepIntoTheClear(item: Span, container: Span, covered: number): number {
  const beforeStart = item.left - (container.left + covered);
  const pastEnd = item.right - (container.right - covered);
  if (beforeStart < 0) return beforeStart;
  return Math.max(0, Math.min(pastEnd, beforeStart));
}
