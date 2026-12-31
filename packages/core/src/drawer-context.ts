import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { DrawerBase, DrawerPart } from "#/src/drawer-base.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type DrawerContextValue = DrawerBase & {
  readonly carried: Carrier<DrawerPart>;
};

export const DrawerContext = createContext<DrawerContextValue | null>(null);

export const useDrawer = requiredContext(DrawerContext, "Drawer.Root");
