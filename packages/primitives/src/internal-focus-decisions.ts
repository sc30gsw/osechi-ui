export type TrapSignal<T> = { readonly activated: T } | { readonly released: T };

export function newerAfter<T>(
  newer: ReadonlySet<T>,
  own: T,
  signal: TrapSignal<T>,
): ReadonlySet<T> {
  if ("released" in signal) {
    if (!newer.has(signal.released)) return newer;
    const kept = new Set(newer);
    kept.delete(signal.released);
    return kept;
  }
  return signal.activated === own || newer.has(signal.activated)
    ? newer
    : new Set(newer).add(signal.activated);
}

export function guards(newer: ReadonlySet<unknown>): boolean {
  return newer.size === 0;
}

export type FocusSide = "inside" | "before" | "after";

export type Landing = {
  readonly guards: boolean;
  readonly side: FocusSide;
  readonly fromOutsideThePage: boolean;
};

export type Edge = "first" | "last";

export function bringBackEdge(landing: Landing): Edge | undefined {
  if (!landing.guards || landing.side === "inside") return undefined;
  return landing.side === "before" && !landing.fromOutsideThePage ? "last" : "first";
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
