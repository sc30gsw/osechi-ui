import type * as Library from "#/packages/core/src/index.ts";

export const jsonInputDefaults = {
  JsonInput: { formatOnBlur: "false", indentSpaces: "2" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
