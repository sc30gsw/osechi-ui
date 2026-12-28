import type * as Library from "#/packages/core/src/index.ts";

export const numberFormatterDefaults = {
  NumberFormatter: {
    allowNegative: "true",
    decimalSeparator: '"."',
    fixedDecimalScale: "false",
    prefix: '""',
    suffix: '""',
    thousandSeparator: "false",
    thousandsGroupStyle: '"thousand"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
