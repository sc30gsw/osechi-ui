import type * as Library from "#/packages/core/src/index.ts";

export const colorInputDefaults = {
  ColorInput: {
    closeOnColorSwatchClick: "false",
    disallowInput: "false",
    fixOnBlur: "true",
    format: '"hex"',
    leftSectionPointerEvents: '"none"',
    readOnly: "false",
    size: '"sm"',
    swatchesPerRow: "10",
    withEyeDropper: "true",
    withPicker: "true",
    withPreview: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
