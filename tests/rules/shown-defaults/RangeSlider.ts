import type * as Library from "#/packages/core/src/index.ts";

export const rangeSliderDefaults = {
  RangeSlider: {
    look: '"thick"',
    max: "100",
    min: "0",
    minRange: "10",
    orientation: '"horizontal"',
    pushOnOverlap: "true",
    showLabelOnHover: "true",
    size: '"md"',
    step: "1",
    variant: '"default"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
