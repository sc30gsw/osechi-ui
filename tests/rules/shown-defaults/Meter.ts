import type * as Library from "#/packages/core/src/index.ts";

export const meterDefaults = {
  Meter: { min: "0", max: "100" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
