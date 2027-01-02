export type SliderMove =
  | "first"
  | "last"
  | { readonly by: "step" | "largeStep"; readonly toward: 1 | -1 };

export type Span = { readonly from: number; readonly to: number };

export type SliderRuler = {
  readonly shown: Span;
  readonly reached: Span;
  readonly step: number;
  readonly largeStep: number;
  readonly decimals: number;
  readonly stops: readonly number[] | undefined;
};

type RulerOptions = {
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly largeStep?: number;
  readonly precision?: number;
  readonly domain?: readonly [number, number];
  readonly restrictToMarks?: boolean;
  readonly marks?: readonly { readonly value: number }[];
};

export const clampTo = (value: number, { from, to }: Span) => Math.min(Math.max(value, from), to);

export const isWithin = (value: number, { from, to }: Span) => value >= from && value <= to;

export function pairWithin(
  [one, other]: readonly [number, number],
  span: Span,
): readonly [from: number, to: number] {
  const from = clampTo(one, span);
  const to = clampTo(other, span);
  return from > to ? [to, from] : [from, to];
}

export function decimalsOf(value: number): number {
  const [coefficient, exponent = 0] = String(value).split("e");
  const written = coefficient.split(".")[1]?.length ?? 0;
  return Math.min(100, Math.max(0, written - Number(exponent)));
}

export function rulerOf(options: RulerOptions): SliderRuler {
  const { min, max, step, domain = [min, max] } = options;
  const [from, to] = domain;
  const reached = { from: Math.max(min, from), to: Math.min(max, to) };
  const largeStep = options.largeStep ?? step * 10;
  return {
    shown: { from, to },
    reached,
    step,
    largeStep,
    decimals:
      options.precision ??
      Math.max(...[step, options.largeStep ?? 0, min, max, from, to].map(decimalsOf)),
    stops: options.restrictToMarks
      ? (options.marks ?? [])
          .map(({ value }) => value)
          .filter((value) => isWithin(value, reached))
          .toSorted((one, other) => one - other)
      : undefined,
  };
}

export const canMove = ({ stops }: SliderRuler) => stops === undefined || stops.length > 0;

function rounded(value: number, { decimals, reached }: SliderRuler): number {
  const held = clampTo(value, reached);
  const isAtAnEnd = held === reached.from || held === reached.to;
  return isAtAnEnd ? held : clampTo(Number(held.toFixed(decimals)), reached);
}

export function percentOf(value: number, { shown }: SliderRuler): number {
  if (shown.to === shown.from) return 0;
  return clampTo(((value - shown.from) / (shown.to - shown.from)) * 100, { from: 0, to: 100 });
}

export const pointedAt = (share: number, { shown }: SliderRuler) =>
  shown.from + share * (shown.to - shown.from);

export const valueAt = (share: number, ruler: SliderRuler) =>
  valueAlong(share * (ruler.shown.to - ruler.shown.from), ruler);

export function valueNearest(to: number, ruler: SliderRuler): number | undefined {
  const { reached, shown, stops } = ruler;
  const isAnEnd = to === reached.from || to === reached.to;
  return isAnEnd && stops === undefined ? to : valueAlong(to - shown.from, ruler);
}

function valueAlong(along: number, ruler: SliderRuler): number | undefined {
  const { shown, step, stops } = ruler;
  if (stops === undefined) {
    return rounded(shown.from + Math.round(along / step) * step, ruler);
  }
  const wanted = clampTo(shown.from + along, ruler.reached);
  const [nearest] = stops.toSorted(
    (one, other) => Math.abs(one - wanted) - Math.abs(other - wanted),
  );
  return nearest;
}

function stopAfter(value: number, move: SliderMove, stops: readonly number[]): number | undefined {
  if (move === "first") return stops[0];
  if (move === "last") return stops.at(-1);
  const next =
    move.toward === 1 ? stops.find((stop) => stop > value) : stops.findLast((stop) => stop < value);
  return next ?? stops.find((stop) => stop === value);
}

export function valueAfter(
  value: number,
  move: SliderMove,
  ruler: SliderRuler,
): number | undefined {
  if (ruler.stops !== undefined) return stopAfter(value, move, ruler.stops);
  if (move === "first") return ruler.reached.from;
  if (move === "last") return ruler.reached.to;
  return rounded(value + move.toward * ruler[move.by], ruler);
}

export function moveOf(
  { key, shiftKey, altKey, ctrlKey, metaKey }: KeyboardEvent,
  isRtl: boolean,
): SliderMove | undefined {
  if (altKey || ctrlKey || metaKey) return undefined;
  const by = shiftKey ? "largeStep" : "step";
  const moves: Readonly<Record<string, SliderMove>> = {
    ArrowUp: { by, toward: 1 },
    ArrowDown: { by, toward: -1 },
    ArrowRight: { by, toward: isRtl ? -1 : 1 },
    ArrowLeft: { by, toward: isRtl ? 1 : -1 },
    PageUp: { by: "largeStep", toward: 1 },
    PageDown: { by: "largeStep", toward: -1 },
    Home: "first",
    End: "last",
  };
  return Object.hasOwn(moves, key) ? moves[key] : undefined;
}
