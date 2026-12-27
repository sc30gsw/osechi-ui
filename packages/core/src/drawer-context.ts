import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { DrawerBase, DrawerPart } from "#/src/drawer-base.ts";

export type DrawerContextValue = DrawerBase & {
  readonly carried: Carrier<DrawerPart>;
};

export const DrawerContext = createContext<DrawerContextValue | null>(null);

export function useDrawer(part: string): DrawerContextValue {
  const context = useContext(DrawerContext);
  if (context === null) throw new Error(`${part} must be rendered inside Drawer.Root.`);
  return context;
}
