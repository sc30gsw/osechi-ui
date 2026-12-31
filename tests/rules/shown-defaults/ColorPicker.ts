import type * as Library from "#/packages/core/src/index.ts";

export const colorPickerDefaults = {
  ColorPicker: {
    focusable: "true",
    format: '"hex"',
    size: '"md"',
    swatchesPerRow: "10",
    withPicker: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
