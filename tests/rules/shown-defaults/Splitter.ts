import type * as Library from "#/packages/core/src/index.ts";

export const splitterDefaults = {
  Splitter: {
    handleVariant: '"bar"',
    lineSize: "1",
    orientation: '"horizontal"',
    resetOnDoubleClick: "true",
    withHandle: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
