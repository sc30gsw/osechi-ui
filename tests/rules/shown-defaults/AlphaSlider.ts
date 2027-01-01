import type * as Library from "#/packages/core/src/index.ts";

export const alphaSliderDefaults = {
  AlphaSlider: { focusable: "true", look: '"thick"', size: '"md"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
