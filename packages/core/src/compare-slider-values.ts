import { clampTo, decimalsOf } from "#/src/slider-values.ts";

export type CompareOrientation = "horizontal" | "vertical";

export const whole = { from: 0, to: 100 } as const;

const fewestDecimals = 2;

export const withinWhole = (position: number) =>
  Number.isNaN(position) ? whole.from : clampTo(position, whole);

export function positionAfter(
  position: number,
  { key, altKey, ctrlKey, metaKey }: KeyboardEvent,
  orientation: CompareOrientation,
  step: number,
): number | undefined {
  if (altKey || ctrlKey || metaKey) return undefined;
  const down = orientation === "vertical" ? 1 : -1;
  const moves: Readonly<Record<string, number>> = {
    ArrowLeft: position - step,
    ArrowRight: position + step,
    ArrowDown: position + down * step,
    ArrowUp: position - down * step,
    Home: whole.from,
    End: whole.to,
  };
  const to = Object.hasOwn(moves, key) ? moves[key] : undefined;
  return to === undefined ? undefined : withinWhole(to);
}

export const spokenPosition = (position: number, step: number) =>
  `${Number(position.toFixed(Math.max(fewestDecimals, decimalsOf(step))))}%`;
