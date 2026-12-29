import type * as Library from "#/packages/core/src/index.ts";

export const passwordInputDefaults = {
  PasswordInput: {
    autocomplete: '"current-password"',
    rightSectionPointerEvents: '"all"',
    size: '"sm"',
    visibilityToggleFocusable: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
