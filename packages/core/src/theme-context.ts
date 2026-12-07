import { createContext, useContext } from "solid-js";
import type { SolixTheme } from "#/src/create-theme.ts";

const noTheme: SolixTheme = Object.freeze({});

export const ThemeContext = createContext<() => SolixTheme>(() => noTheme);

export function useTheme(): () => SolixTheme {
  return useContext(ThemeContext);
}
