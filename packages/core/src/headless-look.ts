import { createContext, useContext } from "solid-js";

export const HeadlessLookContext = createContext(false);

export function isHeadlessLook(): boolean {
  return useContext(HeadlessLookContext);
}

type IconBox<Side> = { readonly width: Side; readonly height: Side };

export function iconBox<const Share extends string | undefined>(
  share: Share,
): IconBox<Share | "1em"> {
  const side = isHeadlessLook() ? "1em" : share;
  return { width: side, height: side };
}
