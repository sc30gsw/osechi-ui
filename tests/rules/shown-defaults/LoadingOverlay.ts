import type * as Library from "#/packages/core/src/index.ts";

export const loadingOverlayDefaults = {
  LoadingOverlay: { loadingLabel: '"Loading"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
