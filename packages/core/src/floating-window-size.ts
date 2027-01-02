/** @public */
export type FloatingWindowDimensions = {
  /** The width at the start, in pixels, kept between `minWidth` and `maxWidth`. */
  readonly initialWidth?: number;
  /** The least width, in pixels. */
  readonly minWidth?: number;
  /** The greatest width, in pixels. It wins over a greater `minWidth`. */
  readonly maxWidth?: number;
  /** The height at the start, in pixels, kept between `minHeight` and `maxHeight`. */
  readonly initialHeight?: number;
  /** The least height, in pixels. */
  readonly minHeight?: number;
  /** The greatest height, in pixels. It wins over a greater `minHeight`. */
  readonly maxHeight?: number;
};

/** @public */
export type FloatingWindowSize = { readonly width: number; readonly height: number };

export type FloatingWindowSide = keyof FloatingWindowSize;

type Limits = {
  readonly initial: number | undefined;
  readonly min: number | undefined;
  readonly max: number | undefined;
};

const keyboardStep = 10;

const byArrow: Readonly<Record<string, Partial<FloatingWindowSize>>> = {
  ArrowLeft: { width: -keyboardStep },
  ArrowRight: { width: keyboardStep },
  ArrowUp: { height: -keyboardStep },
  ArrowDown: { height: keyboardStep },
};

export function limitsOf(
  dimensions: FloatingWindowDimensions | undefined,
  side: FloatingWindowSide,
): Limits {
  const [initial, min, max] =
    side === "width"
      ? [dimensions?.initialWidth, dimensions?.minWidth, dimensions?.maxWidth]
      : [dimensions?.initialHeight, dimensions?.minHeight, dimensions?.maxHeight];
  return { initial: initial ?? undefined, min: min ?? undefined, max: max ?? undefined };
}

export function withinLimits(size: number, { min = -Infinity, max = Infinity }: Limits): number {
  return Math.min(Math.max(size, min), max);
}

export function initialSize(limits: Limits): number | undefined {
  return limits.initial === undefined ? undefined : withinLimits(limits.initial, limits);
}

export function resizableSides(
  dimensions: FloatingWindowDimensions | undefined,
): readonly FloatingWindowSide[] {
  return (["width", "height"] as const).filter((side) =>
    Object.values(limitsOf(dimensions, side)).some((limit) => limit !== undefined),
  );
}

export function sizeByKey(
  size: FloatingWindowSize,
  event: Pick<KeyboardEvent, "altKey" | "ctrlKey" | "key" | "metaKey">,
  dimensions: FloatingWindowDimensions | undefined,
): Partial<FloatingWindowSize> | undefined {
  if (event.altKey || event.ctrlKey || event.metaKey) return undefined;
  const moves = byArrow[event.key];
  const asked = resizableSides(dimensions).flatMap((side) => {
    const { min, max } = limitsOf(dimensions, side);
    if (event.key === "Home") return [[side, min ?? size[side]]];
    if (event.key === "End") return [[side, max ?? size[side]]];
    const by = moves?.[side];
    return by === undefined ? [] : [[side, size[side] + by]];
  });
  return asked.length === 0 ? undefined : Object.fromEntries(asked);
}

export function sizeAllowed(
  asked: Partial<FloatingWindowSize>,
  dimensions: FloatingWindowDimensions | undefined,
  room: FloatingWindowSize,
): Partial<FloatingWindowSize> {
  return Object.fromEntries(
    resizableSides(dimensions).flatMap((side) => {
      const size = asked[side];
      if (size === undefined) return [];
      const allowed = Math.min(withinLimits(size, limitsOf(dimensions, side)), room[side]);
      return [[side, Math.max(allowed, 0)]];
    }),
  );
}
