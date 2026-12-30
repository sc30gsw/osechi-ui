import type * as Library from "#/packages/core/src/index.ts";

export const hueSliderDefaults = {
  HueSlider: { focusable: "true", size: '"md"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
