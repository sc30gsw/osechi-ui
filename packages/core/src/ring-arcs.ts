export type RingArc = { readonly start: number; readonly length: number; readonly round: boolean };

export type RingLayout = {
  readonly track: readonly RingArc[];
  readonly sections: readonly { readonly index: number; readonly arcs: readonly RingArc[] }[];
};

type Ring = {
  readonly values: readonly number[];
  readonly gap: number;
  readonly cap: number;
  readonly segments: number;
};

const whole = 100;

export const percentOf = (value: number) => Math.min(Math.max(value, 0), whole) || 0;

const degreesInPercent = 360 / whole;

function startsOf(values: readonly number[]): readonly number[] {
  let sum = 0;
  return [0, ...values.map((value) => (sum += Math.max(value, 0) || 0))];
}

function segmentedRing({ values, gap, cap, segments }: Ring): RingLayout {
  const length = whole / segments;
  const drawn = Math.max(length - Math.min(gap, length / 2) - cap, 0);
  const arcs = Array.from({ length: segments }, (_, place) => ({
    start: place * length + cap / 2,
    length: drawn,
    round: cap > 0,
    middle: (place + 0.5) * length,
  }));
  const starts = startsOf(values);
  const between = (from: number, to: number) =>
    arcs
      .filter(({ middle }) => middle >= from && middle < to)
      .map(({ middle: _middle, ...arc }) => arc);
  return {
    track: between(starts[values.length], Number.POSITIVE_INFINITY),
    sections: values.map((_, index) => ({
      index,
      arcs: between(starts[index], starts[index + 1]),
    })),
  };
}

function lastBeforeTheOnesBetween(count: number): readonly number[] {
  const order = Array.from({ length: count }, (_, index) => index);
  return count < 3 ? order : [0, count - 1, ...order.slice(1, -1)];
}

function wholeRing({ values, gap, cap }: Ring): RingLayout {
  const starts = startsOf(values);
  const filled = percentOf(starts[values.length]);
  return {
    track: [{ start: filled, length: whole - filled, round: false }],
    sections: lastBeforeTheOnesBetween(values.length).map((index) => ({
      index,
      arcs: [
        {
          start: starts[index],
          length: Math.max(percentOf(values[index]) - gap, 0),
          round: cap > 0 && (index === 0 || index === values.length - 1),
        },
      ],
    })),
  };
}

export type RingOptions = {
  readonly values: readonly number[];
  readonly thickness: number;
  readonly radius: number;
  readonly roundCaps: boolean | undefined;
  readonly sectionGap: number | undefined;
  readonly segments: number | undefined;
};

export function segmentCount(segments: number | undefined): number {
  return segments !== undefined && segments >= 1 && Number.isFinite(segments)
    ? Math.floor(segments)
    : 0;
}

export function ringLayout(options: RingOptions): RingLayout {
  const segments = segmentCount(options.segments);
  const gapInDegrees = options.sectionGap ?? (segments > 0 ? Math.min(4, 90 / segments) : 0);
  const ring: Ring = {
    values: options.values,
    segments,
    gap: Math.max(gapInDegrees / degreesInPercent, 0) || 0,
    cap: options.roundCaps ? (options.thickness / (2 * Math.PI * options.radius)) * whole : 0,
  };
  return segments > 0 ? segmentedRing(ring) : wholeRing(ring);
}
