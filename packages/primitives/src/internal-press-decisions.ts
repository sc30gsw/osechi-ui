type PressStart<T> = { readonly target: T; readonly outside: boolean };

export type PressStarts<T> = ReadonlyMap<number, PressStart<T>>;

export type PressSignal<T> =
  | { readonly type: "down"; readonly pointer: number; readonly start: PressStart<T> }
  | { readonly type: "downInside"; readonly pointer: number }
  | { readonly type: "end"; readonly pointer: number };

export function startsAfter<T>(starts: PressStarts<T>, signal: PressSignal<T>): PressStarts<T> {
  const next = new Map(starts);
  const start = starts.get(signal.pointer);
  if (signal.type === "down") next.set(signal.pointer, signal.start);
  else if (signal.type === "end") next.delete(signal.pointer);
  else if (start) next.set(signal.pointer, { ...start, outside: false });
  return next;
}

export function startedOutside<T>(
  start: PressStart<T> | undefined,
  isOnPage: (target: T) => boolean,
): boolean {
  return start !== undefined && start.outside && isOnPage(start.target);
}
