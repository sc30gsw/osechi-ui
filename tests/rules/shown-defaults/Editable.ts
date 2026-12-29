import type * as Library from "#/packages/core/src/index.ts";

export const editableDefaults = {
  Editable: {
    activationMode: '"focus"',
    autosize: "false",
    multiline: "false",
    selectOnFocus: "true",
    submitMode: '"both"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
