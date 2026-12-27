import { createContext, useContext } from "solid-js";
import type { Behaviour, tabs } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import type { Carrier } from "#/src/carried-styling.ts";
import type { SteppedList } from "#/src/step-over-disabled.ts";

export type TabsOrientation = "horizontal" | "vertical";

export type TabsVariant =
  | "default"
  | "outline"
  | "pills"
  | "inset"
  | "pill-compact"
  | "contained"
  | "enclosed";

export type TabsPlacement = "left" | "right";

export type TabsCarriedPart = "list" | "tab" | "tabSection" | "tabLabel" | "panel";

type TabsLook = {
  readonly variant: TabsVariant;
  readonly orientation: TabsOrientation | undefined;
  readonly placement: TabsPlacement;
  readonly inverted: boolean;
};

type TabsSide = "block-start" | "block-end" | "inline-start" | "inline-end";

export type TabsLineSelectors = { readonly [Side in TabsSide]: `[data-line="${Side}"]` };

export type TabsOpenSelectors = { readonly [Side in TabsSide]: `[data-open="${Side}"]` };

export type TabsVariantSelectors = {
  readonly [Variant in TabsVariant]: `[data-variant="${Variant}"]`;
};

function lineSide(look: TabsLook): TabsSide | undefined {
  if (look.variant !== "default" && look.variant !== "inset") return undefined;
  if (look.orientation !== "vertical") return look.inverted ? "block-start" : "block-end";
  return look.placement === "right" ? "inline-end" : "inline-start";
}

export function openSide(look: TabsLook): TabsSide | undefined {
  if (look.variant !== "enclosed") return undefined;
  if (look.orientation !== "vertical") return look.inverted ? "block-start" : "block-end";
  return look.placement === "right" ? "inline-start" : "inline-end";
}

export function lookAttributes(look: TabsLook) {
  const vertical = look.orientation === "vertical";
  return {
    variant: look.variant,
    placement: vertical ? look.placement : undefined,
    inverted: !vertical && look.inverted,
    line: lineSide(look),
    open: openSide(look),
  };
}

export function memberLook(look: TabsLook, variant: TabsVariant = look.variant) {
  return lookAttributes({ ...look, variant });
}

type MarkSource = "app" | "list";

export type TabsMark = { readonly drawnBy: MarkSource };

export const TabsMarkSource = createContext<MarkSource>("app");

export type TabsSelectedTab = {
  readonly value: string;
  readonly element: () => HTMLElement | undefined;
  readonly ownVariant: boolean;
  readonly unstyled: boolean | undefined;
  readonly color: unknown;
};

type TabsContextValue = {
  behaviour: Behaviour<typeof tabs>;
  selected: () => string | null;
  baseId: () => string | undefined;
  steps: SteppedList<string>;
  pressedByAStep: () => boolean;
  pressByKey: (tab: HTMLElement) => void;
  allowTabDeactivation: () => boolean;
  keepMounted: () => boolean;
  keepMountedMode: () => KeepMountedMode;
  look: () => TabsLook;
  autoContrast: () => boolean | undefined;
  carried: Carrier<TabsCarriedPart>;
  unstyled: () => boolean | undefined;
  indicated: () => boolean;
  markDrawnBy: (source: MarkSource) => boolean;
  drawMark: (mark: TabsMark) => () => void;
  selectedTab: () => TabsSelectedTab | undefined;
  registerTab: (selectedTab: () => TabsSelectedTab | undefined) => () => void;
};

export const TabsContext = createContext<TabsContextValue | null>(null);

export function useTabs(part: string): TabsContextValue {
  const context = useContext(TabsContext);
  if (context === null) throw new Error(`${part} must be rendered inside Tabs.`);
  return context;
}
