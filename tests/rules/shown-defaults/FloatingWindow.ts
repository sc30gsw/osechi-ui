import type * as Library from "#/packages/core/src/index.ts";

export const floatingWindowDefaults = {
  FloatingWindow: {
    component: '"div"',
    constrainOffset: "0",
    constrainToViewport: "true",
    enabled: "true",
    withinPortal: "true",
  },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
