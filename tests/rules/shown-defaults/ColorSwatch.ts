import type * as Library from "#/packages/core/src/index.ts";

export const colorSwatchDefaults = {
  ColorSwatch: { component: '"div"', withShadow: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
