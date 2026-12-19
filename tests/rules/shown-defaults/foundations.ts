import type * as Library from "#/packages/core/src/index.ts";

export const foundationsDefaults = {
  Transition: { duration: "250", transition: '"fade"' },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
