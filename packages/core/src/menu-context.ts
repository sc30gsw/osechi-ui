import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { MenuAsk } from "#/src/menu-states.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type MenuVariant = "default" | "filled";

export type MenuPart =
  | "dropdown"
  | "arrow"
  | "overlay"
  | "item"
  | "itemLabel"
  | "itemBody"
  | "itemDescription"
  | "itemSection"
  | "label"
  | "divider";

type MenuContextValue = {
  readonly opened: () => boolean;
  readonly ask: (what: MenuAsk) => void;
  readonly variant: () => MenuVariant;
  readonly loop: () => boolean;
  readonly closeOnItemClick: () => boolean;
  readonly itemTabIndex: () => -1 | 0;
  readonly isSized: () => boolean;
  readonly focusesTheDropdown: () => boolean;
  readonly carried: Carrier<MenuPart>;
};

export const MenuContext = createContext<MenuContextValue | null>(null);

export const useMenu = requiredContext(MenuContext, "Menu");
