import type { JSX } from "@solidjs/web";
import { createContext, useContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { MenuAsk } from "#/src/menu-states.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type MenuVariant = "default" | "filled";

export type MenuLabelAlignment = "all" | "with-indicators" | "none";

export type MenuPart =
  | "dropdown"
  | "arrow"
  | "overlay"
  | "item"
  | "itemLabel"
  | "itemBody"
  | "itemDescription"
  | "itemIndicator"
  | "itemSection"
  | "label"
  | "divider";

type MenuContextValue = {
  readonly opened: () => boolean;
  readonly ask: (what: MenuAsk) => void;
  readonly variant: () => MenuVariant;
  readonly loop: () => boolean;
  readonly closeOnItemClick: () => boolean;
  readonly alignItemsLabels: () => MenuLabelAlignment;
  readonly checkIcon: () => JSX.Element;
  readonly itemTabIndex: () => -1 | 0;
  readonly isSized: () => boolean;
  readonly focusesTheDropdown: () => boolean;
  readonly carried: Carrier<MenuPart>;
};

export const MenuContext = createContext<MenuContextValue | null>(null);

export const useMenu = requiredContext(MenuContext, "Menu");

type MenuGroupContextValue = {
  readonly has: (value: unknown) => boolean;
  readonly press: (value: string) => void;
};

export const MenuCheckboxGroupContext = createContext<MenuGroupContextValue | null>(null);

export const useMenuCheckboxGroup = () => useContext(MenuCheckboxGroupContext);

export const MenuRadioGroupContext = createContext<MenuGroupContextValue | null>(null);

export const useMenuRadioGroup = () => useContext(MenuRadioGroupContext);
