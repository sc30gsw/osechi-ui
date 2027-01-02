import { ownValueOf } from "#/src/own-value.ts";
import type { ScaleValue } from "#/src/style-props.ts";

type SizeLengths = {
  readonly gap: number;
  readonly presence: number;
  readonly primary: ScaleValue<"font-size">;
  readonly secondary: ScaleValue<"font-size">;
};

/** @public */
export type PersonaSize = "xs" | "sm" | "md" | "lg" | "xl";

const personaSizes: Readonly<Record<PersonaSize, SizeLengths>> = {
  xs: { gap: 8, presence: 8, primary: "xs", secondary: "xs" },
  sm: { gap: 10, presence: 10, primary: "sm", secondary: "xs" },
  md: { gap: 12, presence: 12, primary: "md", secondary: "sm" },
  lg: { gap: 14, presence: 14, primary: "lg", secondary: "md" },
  xl: { gap: 16, presence: 16, primary: "xl", secondary: "lg" },
};

export function personaSizeLengths(size: PersonaSize | undefined): Partial<SizeLengths> {
  return ownValueOf(personaSizes, String(size)) ?? {};
}
