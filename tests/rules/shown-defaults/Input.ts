import type * as Library from "#/packages/core/src/index.ts";

export const inputDefaults = {
  Input: {
    component: '"input"',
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
  InputClearButton: { variant: '"transparent"' },
  InputDescription: { component: '"p"' },
  InputError: { component: '"p"' },
  InputLabel: { component: '"label"', required: "false" },
  InputSuccess: { component: '"p"' },
  InputPlaceholder: { error: "false" },
  InputWrapper: { labelElement: '"label"', required: "false" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
