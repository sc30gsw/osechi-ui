import type * as Library from "#/packages/core/src/index.ts";

export const fileSizeDefaults = {
  FileSize: {
    unit: '"byte"',
    unitSystem: '"decimal"',
    unitDisplay: '"short"',
    maximumFractionDigits: "2",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
