import { createContext } from "solid-js";
import type { Carrier } from "#/src/carried-styling.ts";
import type { MenubarBar, MenubarEntry } from "#/src/create-menubar-state.ts";
import type { FloatingPosition } from "#/src/floating-position.ts";
import type { LetterSearch } from "#/src/letter-search.ts";
import type { MenubarLayout, MenubarOpenSource } from "#/src/menubar-states.ts";
import { requiredContext } from "#/src/parent-context.ts";

export type MenubarPart = "root" | "target";

type MenubarContextValue = {
  readonly bar: () => MenubarBar;
  readonly trigger: () => MenubarOpenSource;
  readonly position: () => FloatingPosition;
  readonly unstyled: () => boolean | undefined;
  readonly layout: () => MenubarLayout;
  readonly holds: (node: EventTarget | null) => boolean;
  readonly staysOpen: () => void;
  readonly closesSoon: () => void;
  readonly letters: LetterSearch;
  readonly carried: Carrier<MenubarPart>;
};

export const MenubarContext = createContext<MenubarContextValue | null>(null);

export const useMenubar = requiredContext(MenubarContext, "Menubar");

type MenubarMenuContextValue = {
  readonly index: () => number;
  readonly opened: () => boolean;
  readonly disabled: () => boolean;
  readonly setEntry: (entry: MenubarEntry | undefined) => void;
};

export const MenubarMenuContext = createContext<MenubarMenuContextValue | null>(null);

export const useMenubarMenu = requiredContext(MenubarMenuContext, "Menubar.Menu");
