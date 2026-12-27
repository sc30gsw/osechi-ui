export function holdsTab<T>(own: T, trapsAroundFocus: readonly T[]): boolean {
  return trapsAroundFocus.at(-1) === own;
}

export function takesFirstFocus<T>(before: T, now: T, isInside: (at: T) => boolean): boolean {
  return now === before || !isInside(now);
}

export function tabTargets<T>(
  order: readonly T[],
  from: T,
  isPast: (stop: T) => boolean,
): readonly T[] {
  const held = order.indexOf(from);
  const start = held === -1 ? Math.max(order.findIndex(isPast), 0) : held + 1;
  return [...order.slice(start), ...order.slice(0, start)].filter((stop) => stop !== from);
}

export function firstTaking<T>(
  candidates: Iterable<T>,
  takes: (candidate: T) => boolean,
): T | undefined {
  for (const candidate of candidates) {
    if (takes(candidate)) return candidate;
  }
  return undefined;
}

export type FocusAtClose = "nothing" | "body" | "inside" | "elsewhere";

export function returnsFocus(at: FocusAtClose, shouldReturnFocus: () => boolean): boolean {
  return at !== "elsewhere" && shouldReturnFocus();
}
