import type * as Library from "#/packages/core/src/index.ts";

export const fileInputDefaults = {
  FileInput: {
    clearSectionMode: '"both"',
    clearable: "false",
    component: '"button"',
    multiple: "false",
    readOnly: "false",
    size: '"sm"',
    withAria: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
