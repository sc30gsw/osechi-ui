export type CarouselOrientation = "horizontal" | "vertical";

export type CarouselStep = "next" | "previous";

export type CarouselMove = CarouselStep | { readonly to: number };

type Place = { readonly index: number; readonly count: number; readonly loop: boolean };

type KeyAnswer = {
  readonly move: CarouselMove;
  readonly announces?: CarouselStep;
  readonly focusesIndicator: boolean;
};

const arrows = { ArrowRight: "next", ArrowLeft: "previous" } as const;

const indicatorArrows = {
  horizontal: arrows,
  vertical: { ArrowDown: "next", ArrowUp: "previous" },
} as const satisfies Record<CarouselOrientation, object>;

export const valueAt = <Value>(table: Readonly<Partial<Record<string, Value>>>, key: string) =>
  Object.hasOwn(table, key) ? table[key] : undefined;

export function landingOf(move: CarouselMove, from: Place): number {
  if (from.count === 0) return from.index;
  if (typeof move === "object") return Math.min(Math.max(0, move.to), from.count - 1);
  const next = move === "next" ? from.index + 1 : from.index - 1;
  if (next >= 0 && next < from.count) return next;
  return from.loop ? (next + from.count) % from.count : from.index;
}

function endFor(key: string, count: number): CarouselMove | undefined {
  if (key === "Home") return { to: 0 };
  return key === "End" ? { to: count - 1 } : undefined;
}

export function answerToKey(
  key: string,
  heard: {
    readonly orientation: CarouselOrientation;
    readonly count: number;
    readonly indicator: number | undefined;
    readonly withKeyboardEvents: boolean;
  },
): KeyAnswer | undefined {
  const end = endFor(key, heard.count);
  const announces = heard.withKeyboardEvents ? valueAt<CarouselStep>(arrows, key) : undefined;
  if (heard.indicator !== undefined && heard.count > 0) {
    const step = valueAt<CarouselStep>(indicatorArrows[heard.orientation], key);
    const place = { index: heard.indicator, count: heard.count, loop: true };
    const move = step === undefined ? end : { to: landingOf(step, place) };
    if (move !== undefined) return { move, announces, focusesIndicator: true };
  }
  const move = heard.withKeyboardEvents ? (end ?? announces) : undefined;
  return move === undefined ? undefined : { move, announces, focusesIndicator: false };
}
