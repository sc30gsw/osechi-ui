import type * as Library from "#/packages/core/src/index.ts";

export const overlayDefaults = {
  Overlay: { component: '"div"', zIndex: "200" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
