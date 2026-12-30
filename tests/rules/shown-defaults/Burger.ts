import type * as Library from "#/packages/core/src/index.ts";

export const burgerDefaults = {
  Burger: { closedState: '"x"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
