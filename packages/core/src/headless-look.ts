import { createContext, useContext } from "solid-js";
import type { ProvidedColorScheme } from "#/src/color-scheme.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";

export type LookOutside = {
  readonly scheme: ProvidedColorScheme | null;
  readonly writtenTheme: () => OsechiTheme;
  readonly unwrittenThemes: readonly (() => OsechiTheme | undefined)[];
};

export const LookOutsideContext = createContext<LookOutside | null>(null);

export function isHeadlessLook(): boolean {
  return useContext(LookOutsideContext) !== null;
}

type IconBox<Side> = { readonly width: Side; readonly height: Side };

export function iconBox<const Share extends string | undefined>(
  share: Share,
): IconBox<Share | "1em"> {
  const side = isHeadlessLook() ? "1em" : share;
  return { width: side, height: side };
}
