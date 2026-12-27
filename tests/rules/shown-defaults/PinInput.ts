import type * as Library from "#/packages/core/src/index.ts";

export const pinInputDefaults = {
  PinInput: {
    ariaLabel: '"PinInput"',
    gap: '"xs"',
    length: "4",
    manageFocus: "true",
    oneTimeCode: "true",
    placeholder: '"○"',
    size: '"sm"',
    type: '"alphanumeric"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
