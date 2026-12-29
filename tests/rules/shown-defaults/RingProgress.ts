import type * as Library from "#/packages/core/src/index.ts";

export const ringProgressDefaults = {
  RingProgress: { size: "120", startAngle: "270", thickness: "12", withAria: "true" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
