type Pages = { start: number; end: number; siblings: number; boundaries: number };

export function firstPageOf(startValue: number): number {
  return Math.max(Math.trunc(startValue), 1);
}

export function lastPageOf(total: number, start: number): number {
  return Math.max(Math.trunc(total) || start, start);
}

export function pageWithin(page: number, start: number, end: number): number {
  if (page < start) return start;
  return page > end ? end : page;
}

function pagesFrom(start: number, end: number): number[] {
  return Array.from({ length: end - start + 1 }, (_, index) => start + index);
}

export function pagesAround(active: number, pages: Pages): (number | "dots")[] {
  const sides = pages.siblings * 2;
  const mostShown = sides + 3 + pages.boundaries * 2;
  if (mostShown >= pages.end - pages.start + 1) return pagesFrom(pages.start, pages.end);
  const lastAtStart = pages.start + pages.boundaries - 1;
  const firstAtEnd = pages.end - pages.boundaries + 1;
  const left = Math.max(active - pages.siblings, lastAtStart);
  const right = Math.min(active + pages.siblings, firstAtEnd - 1);
  const dotsBefore = left > lastAtStart + 2;
  const dotsAfter = right < firstAtEnd - 2;
  const atStart = pagesFrom(pages.start, lastAtStart);
  const atEnd = pagesFrom(firstAtEnd, pages.end);
  if (!dotsBefore && dotsAfter) {
    return [...pagesFrom(pages.start, lastAtStart + sides + 2), "dots", ...atEnd];
  }
  if (dotsBefore && !dotsAfter) {
    return [...atStart, "dots", ...pagesFrom(firstAtEnd - sides - 2, pages.end)];
  }
  return [...atStart, "dots", ...pagesFrom(left, right), "dots", ...atEnd];
}
