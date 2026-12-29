import type * as Library from "#/packages/core/src/index.ts";

export const tiltDefaults = {
  Tilt: { maxRotate: "15", resetOnLeave: "true", transitionDuration: "150" },
  TiltLayer: { depth: "1", shift: "20" },
} satisfies { readonly [Name in keyof typeof Library]?: Readonly<Record<string, string>> };
