export type PaginationEdge = "first" | "previous" | "next" | "last";

export type PagePosition = {
  readonly active: number;
  readonly first: number;
  readonly last: number;
};

export type FocusPlace = "control" | "nowhere" | "elsewhere";

const leadsBack = (edge: PaginationEdge) => edge === "first" || edge === "previous";

export function lastPage(total: number, first: number): number {
  return Math.max(Math.trunc(total) || first, first);
}

export function isAtEnd(edge: PaginationEdge, { active, first, last }: PagePosition): boolean {
  return active === (leadsBack(edge) ? first : last);
}

export function givesFocusAway(edge: {
  readonly ended: boolean;
  readonly pressed: boolean;
  readonly focus: FocusPlace;
}): boolean {
  if (!edge.ended) return false;
  return edge.focus === "control" || (edge.focus === "nowhere" && edge.pressed);
}

export function inThePlaceOf<T>(place: number, controls: readonly T[]): T | undefined {
  return controls[place] ?? controls.at(-1);
}

export function landingOrder<T>(
  edge: PaginationEdge,
  activePage: T | undefined,
  controls: readonly T[],
): T[] {
  const nearest = leadsBack(edge) ? [...controls] : controls.toReversed();
  return activePage === undefined ? nearest : [activePage, ...nearest];
}
