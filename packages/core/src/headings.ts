export const headingOrders = [1, 2, 3, 4, 5, 6] as const;

export type HeadingOrder = (typeof headingOrders)[number];

export type HeadingLevel = `h${HeadingOrder}`;

export const headingLevels: readonly HeadingLevel[] = headingOrders.map(headingOf);

const levels: ReadonlySet<unknown> = new Set(headingLevels);

export function headingOf(order: HeadingOrder): HeadingLevel {
  return `h${order}`;
}

export function isHeading(size: unknown): size is HeadingLevel {
  return levels.has(size);
}
