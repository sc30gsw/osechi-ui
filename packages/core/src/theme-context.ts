import { createContext, useContext } from "solid-js";
import type { OsechiTheme } from "#/src/create-theme.ts";

export const noTheme: OsechiTheme = Object.freeze({});

export const ThemeContext = createContext<() => OsechiTheme>(() => noTheme);

export function useTheme(): () => OsechiTheme {
  return useContext(ThemeContext);
}
