import { localStorageColorSchemeManager, type OsechiColorScheme } from "@osechi/core";
import { playgroundColorSchemeKey } from "#/src/sections/color-scheme-setups.ts";

export const pageColorScheme: OsechiColorScheme = "auto";
export const pageColorSchemeManager = () =>
  localStorageColorSchemeManager({ key: playgroundColorSchemeKey });
