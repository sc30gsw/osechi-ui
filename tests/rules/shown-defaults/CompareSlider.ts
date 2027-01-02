import type * as Library from "#/packages/core/src/index.ts";

export const compareSliderDefaults = {
  CompareSlider: {
    defaultPosition: "50",
    keyboardStep: "5",
    orientation: '"horizontal"',
    withHandle: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
