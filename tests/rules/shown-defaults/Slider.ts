import type * as Library from "#/packages/core/src/index.ts";

export const sliderDefaults = {
  Slider: {
    look: '"thick"',
    max: "100",
    min: "0",
    orientation: '"horizontal"',
    showLabelOnHover: "true",
    size: '"md"',
    step: "1",
    variant: '"default"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
