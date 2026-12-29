import type * as Library from "#/packages/core/src/index.ts";

export const maskInputDefaults = {
  MaskInput: {
    alwaysShowMask: "false",
    autoClear: "false",
    showMaskOnFocus: "true",
    type: '"text"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
