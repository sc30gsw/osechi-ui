type PillLengths = {
  readonly height: string;
  readonly fontSize: string;
  readonly gap: string;
};

const pillSizes = {
  xs: { height: "1.125rem", fontSize: "0.625rem", gap: "0.375rem" },
  sm: { height: "1.375rem", fontSize: "0.75rem", gap: "0.5rem" },
  md: { height: "1.5625rem", fontSize: "0.875rem", gap: "0.625rem" },
  lg: { height: "1.75rem", fontSize: "1rem", gap: "0.75rem" },
  xl: { height: "2rem", fontSize: "1.125rem", gap: "0.75rem" },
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
