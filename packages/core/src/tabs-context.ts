import { createContext, useContext } from "solid-js";
import type { Behaviour, tabs } from "#/src/headless.ts";
import type { CarriedStyling } from "#/src/parts.ts";
import type { SteppedList } from "#/src/step-over-disabled.ts";

export type TabsOrientation = "horizontal" | "vertical";

export type TabsVariant = "default" | "outline" | "pills";

export type TabsPlacement = "left" | "right";

export type KeepMountedMode = "activity" | "display-none";

type TabsLook = {
  readonly variant: TabsVariant;
  readonly orientation: TabsOrientation | undefined;
  readonly placement: TabsPlacement;
  readonly inverted: boolean;
};

export function lookAttributes(look: TabsLook) {
  const vertical = look.orientation === "vertical";
  return {
    variant: look.variant,
    placement: vertical ? look.placement : undefined,
    inverted: !vertical && look.inverted,
  };
}

type TabsContextValue = {
  behaviour: Behaviour<typeof tabs>;
  selected: () => string | null;
  baseId: () => string | undefined;
  steps: SteppedList<string>;
  allowTabDeactivation: () => boolean;
  keepMounted: () => boolean;
  keepMountedMode: () => KeepMountedMode;
  look: () => ReturnType<typeof lookAttributes>;
  autoContrast: () => boolean | undefined;
  carried: (parts: Readonly<Record<string, string>>) => CarriedStyling;
  indicated: () => boolean;
  indicate: () => () => void;
};

export const TabsContext = createContext<TabsContextValue | null>(null);

export function useTabs(part: string): TabsContextValue {
  const context = useContext(TabsContext);
  if (context === null) throw new Error(`${part} must be rendered inside Tabs.`);
  return context;
}
