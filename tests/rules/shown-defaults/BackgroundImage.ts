import type * as Library from "#/packages/core/src/index.ts";

export const backgroundImageDefaults = {
  BackgroundImage: { component: '"div"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
