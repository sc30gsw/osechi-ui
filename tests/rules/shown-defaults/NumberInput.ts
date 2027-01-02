import type * as Library from "#/packages/core/src/index.ts";

export const numberInputDefaults = {
  NumberInput: {
    allowDecimal: "true",
    allowLeadingZeros: "true",
    allowNegative: "true",
    clampBehavior: '"blur"',
    controlsPosition: '"right"',
    decimalSeparator: '"."',
    fixedDecimalScale: "false",
    hideControls: "false",
    prefix: '""',
    selectAllOnFocus: "false",
    size: '"sm"',
    startValue: "0",
    step: "1",
    suffix: '""',
    thousandSeparator: "false",
    thousandsGroupStyle: '"thousand"',
    trimLeadingZeroesOnBlur: "true",
    type: '"text"',
    withKeyboardEvents: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
