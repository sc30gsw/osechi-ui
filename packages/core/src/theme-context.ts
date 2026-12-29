import { createContext, useContext } from "solid-js";
import type { OsechiTheme } from "#/src/create-theme.ts";

export const noTheme: OsechiTheme = Object.freeze({});

export const ThemeContext = createContext<() => OsechiTheme>(() => noTheme);

/**
 * The theme of the nearest `OsechiProvider`, merged with those around it unless its `inherit` is `false`, as a function that follows it: `useTheme()().other`. It holds what the providers give and none of the library's defaults, which `mergeThemes(defaultTheme, theme())` fills in. Call it where a component is set up.
 *
 * @public
 */
export function useTheme(): () => OsechiTheme {
  return useContext(ThemeContext);
}
