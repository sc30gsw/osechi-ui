import type * as Library from "#/packages/core/src/index.ts";

export const pillsInputDefaults = {
  PillsInput: { size: '"sm"' },
  PillsInputField: { type: '"visible"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
