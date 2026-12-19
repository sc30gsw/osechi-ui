import type { OsechiColorScheme, systemColorScheme } from "#/src/color-schemes.ts";

/** @public */
export type OsechiComputedColorScheme = Exclude<OsechiColorScheme, typeof systemColorScheme>;
