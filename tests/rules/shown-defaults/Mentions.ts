import type * as Library from "#/packages/core/src/index.ts";

export const mentionsDefaults = {
  Mentions: {
    a11ySuggestionsListLabel: '"Suggestions"',
    anchorMode: '"caret"',
    errorMessage: '"Failed to load suggestions"',
    loadingMessage: '"Loading…"',
    maxDropdownHeight: "220",
    mode: '"interactive"',
    readOnly: "false",
    singleLine: "false",
    size: '"sm"',
    suggestionsDisplay: '"overlay"',
    suggestionsPlacement: '"below"',
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
