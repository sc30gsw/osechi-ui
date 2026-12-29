import type * as Library from "#/packages/core/src/index.ts";

export const rollingNumberDefaults = {
  RollingNumber: {
    animationDuration: "600",
    decimalSeparator: '"."',
    fixedDecimalScale: "false",
    prefix: '""',
    suffix: '""',
    tabularNumbers: "true",
    thousandSeparator: "false",
    timingFunction: '"ease"',
    withLiveRegion: "false",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
