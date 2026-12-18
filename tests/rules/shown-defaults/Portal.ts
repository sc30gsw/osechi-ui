import type * as Library from "#/packages/core/src/index.ts";

export const portalDefaults = {
  Portal: { reuseTargetNode: "true" },
  OptionalPortal: { withinPortal: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
