import type { ScaleValue } from "#/src/style-props.ts";

type Length = number | (string & {});

type StatLengths = {
  readonly gap: Length;
  readonly value: Length;
  readonly label: ScaleValue<"font-size">;
  readonly icon: Length;
};

const statSizes = {
  xs: { gap: 8, value: 20, label: "xs", icon: 34 },
  sm: { gap: 10, value: 24, label: "xs", icon: 40 },
  md: { gap: 12, value: 30, label: "sm", icon: 46 },
  lg: { gap: 14, value: 36, label: "sm", icon: 54 },
  xl: { gap: 16, value: 44, label: "md", icon: 62 },
} as const satisfies Record<string, StatLengths>;

type NamedSize = keyof typeof statSizes;

export type StatSize = NamedSize | Length;

function isNamedSize(size: StatSize): size is NamedSize {
  return Object.hasOwn(statSizes, size);
}

export function statLengths(size: StatSize | null | undefined): Partial<StatLengths> {
  if (size === null || size === undefined) return {};
  return isNamedSize(size) ? statSizes[size] : { gap: size, value: size, label: size, icon: size };
}
