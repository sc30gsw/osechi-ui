import type * as Library from "#/packages/core/src/index.ts";

export const colorWheelDefaults = {
  ColorWheel: { lightness: "50", saturation: "100", step: "1", withThumbIndicator: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
