import type { ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly gap: number;
  readonly presence: number;
  readonly primary: ScaleValue<"font-size">;
  readonly secondary: ScaleValue<"font-size">;
};

const personaSizes = {
  xs: { gap: 8, presence: 8, primary: "xs", secondary: "xs" },
  sm: { gap: 10, presence: 10, primary: "sm", secondary: "xs" },
  md: { gap: 12, presence: 12, primary: "md", secondary: "sm" },
  lg: { gap: 14, presence: 14, primary: "lg", secondary: "md" },
  xl: { gap: 16, presence: 16, primary: "xl", secondary: "lg" },
} as const satisfies Record<string, SizeLengths>;

export type PersonaSize = keyof typeof personaSizes;

export function personaSizeLengths(size: PersonaSize | undefined): Partial<SizeLengths> {
  return size !== undefined && Object.hasOwn(personaSizes, size) ? personaSizes[size] : {};
}
