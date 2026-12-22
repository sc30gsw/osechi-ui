import type * as Library from "#/packages/core/src/index.ts";

export const textInputDefaults = {
  InputBase: {
    component: '"input"',
    labelElement: '"label"',
    loading: "false",
    loadingPosition: '"right"',
    multiline: "false",
    pointer: "false",
    required: "false",
    size: '"sm"',
    variant: '"default"',
    withAria: "true",
    withErrorStyles: "true",
    withSuccessStyles: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
