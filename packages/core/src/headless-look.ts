import { createContext, createMemo, useContext } from "solid-js";
import type { ProvidedColorScheme } from "#/src/color-scheme.ts";
import type { OsechiTheme } from "#/src/create-theme.ts";
import type { Resolved } from "#/src/style-props.ts";

export type LookOutside = {
  readonly scheme: ProvidedColorScheme | null;
  readonly writtenTheme: () => OsechiTheme;
  readonly unwrittenThemes: readonly (() => OsechiTheme | undefined)[];
};

export const LookOutsideContext = createContext<LookOutside | null>(null);

export function isHeadlessLook(): boolean {
  return useContext(LookOutsideContext) !== null;
}

export const nothingResolved: Resolved = { classes: [], properties: {}, mod: {} };

const withoutLook = <Found extends Resolved>(found: Found): Found => ({
  ...found,
  classes: nothingResolved.classes,
  properties: nothingResolved.properties,
});

export function createResolved<Found extends Resolved>(resolve: () => Found): () => Found {
  return createMemo(isHeadlessLook() ? () => withoutLook(resolve()) : resolve);
}

type IconBox<Side> = { readonly width: Side; readonly height: Side };

export function iconBox<const Share extends string | undefined>(
  share: Share,
): IconBox<Share | "1em"> {
  const side = isHeadlessLook() ? "1em" : share;
  return { width: side, height: side };
}
