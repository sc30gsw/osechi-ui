import type { OsechiColorScheme, systemColorScheme } from "#/src/color-schemes.ts";

export type OsechiComputedColorScheme = Exclude<OsechiColorScheme, typeof systemColorScheme>;
