type PillLengths = {
  readonly height: number;
  readonly fontSize: number;
  readonly gap: number;
};

const pillSizes = {
  xs: { height: 18, fontSize: 10, gap: 6 },
  sm: { height: 22, fontSize: 12, gap: 8 },
  md: { height: 25, fontSize: 14, gap: 10 },
  lg: { height: 28, fontSize: 16, gap: 12 },
  xl: { height: 32, fontSize: 18, gap: 12 },
} as const satisfies Record<string, PillLengths>;

/** @public */
export type PillSize = keyof typeof pillSizes | number | (string & {});

function isNamedSize(size: PillSize): size is keyof typeof pillSizes {
  return Object.hasOwn(pillSizes, size);
}

export function pillLength(
  size: PillSize | null | undefined,
  length: keyof PillLengths,
): string | number | undefined {
  if (size === null || size === undefined) return undefined;
  return isNamedSize(size) ? pillSizes[size][length] : size;
}
