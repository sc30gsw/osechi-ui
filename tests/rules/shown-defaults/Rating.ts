import type * as Library from "#/packages/core/src/index.ts";

export const ratingDefaults = {
  Rating: { color: '"yellow"', count: "5", fractions: "1", size: '"sm"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
