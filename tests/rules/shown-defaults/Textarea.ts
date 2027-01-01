import type * as Library from "#/packages/core/src/index.ts";

export const textareaDefaults = {
  Textarea: { autosize: "false", bottomSectionPointerEvents: '"none"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
