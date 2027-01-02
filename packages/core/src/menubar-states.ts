import { stepPastDisabled } from "#/src/roving-step.ts";

/** @public */
export type MenubarOpenSource = "click" | "hover";

export type MenubarState = {
  readonly open: number | null;
  readonly source: MenubarOpenSource | null;
  readonly active: number;
};

export type MenubarItemFocus = {
  readonly menu: number;
  readonly on: "first" | "last";
};

export type MenubarFocus = MenubarItemFocus | { readonly menu: number; readonly on: "target" };

export type MenubarAnswer = MenubarState & { readonly focus?: MenubarFocus };

export type MenubarLayout = {
  readonly disabled: readonly boolean[];
  readonly loop: boolean;
  readonly rightToLeft: boolean;
};

type MenubarKeyAnswer = MenubarAnswer & { readonly prevents: boolean };

const itemEnteredBy: Readonly<Record<string, "first" | "last" | undefined>> = {
  ArrowDown: "first",
  ArrowUp: "last",
  Enter: "first",
  " ": "first",
};

export function menubarStop(
  disabled: readonly boolean[],
  { open, active }: Pick<MenubarState, "open" | "active">,
): number {
  if (open !== null && disabled[open] === false) return open;
  if (disabled[active] === false) return active;
  const first = disabled.indexOf(false);
  return first === -1 ? active : first;
}

export const menubarOpen = (menu: number, source: MenubarOpenSource): MenubarState => ({
  open: menu,
  source,
  active: menu,
});

export const menubarClose = ({ active }: MenubarState): MenubarState => ({
  open: null,
  source: null,
  active,
});

export function menubarPress(menu: number, state: MenubarState): MenubarAnswer {
  const closes = state.open === menu && state.source !== "hover";
  return closes ? menubarClose(state) : menubarOpen(menu, "click");
}

export function menubarEnter(
  menu: number,
  state: MenubarState,
  trigger: MenubarOpenSource,
  holdsTheFocus: boolean,
): MenubarAnswer {
  const switches = state.open !== null && state.open !== menu;
  if (trigger === "click" && !switches) return state;
  const opened = menubarOpen(menu, trigger);
  return holdsTheFocus ? { ...opened, focus: { menu, on: "target" } } : opened;
}

export function menubarMove(menu: number, state: MenubarState): MenubarAnswer {
  const switches = state.open !== null && state.open !== menu;
  return {
    ...(switches ? menubarOpen(menu, "click") : { ...state, active: menu }),
    focus: { menu, on: "target" },
  };
}

export function menubarStep(from: number, key: string, layout: MenubarLayout): number | undefined {
  const { disabled, loop, rightToLeft } = layout;
  const step = stepPastDisabled(
    disabled,
    from,
    key,
    { vertical: false, rightToLeft, loop },
    "everyMove",
  );
  return step.handled ? step.to : undefined;
}

export function menubarTargetKey(
  menu: number,
  key: string,
  state: MenubarState,
  layout: MenubarLayout,
): MenubarKeyAnswer {
  const reached = menubarStep(menu, key, layout);
  if (reached !== undefined) return { ...menubarMove(reached, state), prevents: true };
  const item = itemEnteredBy[key];
  if (item !== undefined) {
    return { ...menubarOpen(menu, "click"), focus: { menu, on: item }, prevents: true };
  }
  const closes = key === "Escape" || key === "Tab";
  return { ...(closes ? menubarClose(state) : state), prevents: false };
}

export function menubarDropdownKey(
  menu: number,
  key: string,
  state: MenubarState,
  layout: MenubarLayout,
): MenubarKeyAnswer {
  if (key === "Tab") {
    return { ...menubarClose(state), focus: { menu, on: "target" }, prevents: false };
  }
  if (key !== "ArrowLeft" && key !== "ArrowRight") return { ...state, prevents: false };
  const reached = menubarStep(menu, key, layout);
  if (reached === undefined || reached === menu) return { ...state, prevents: true };
  return {
    ...menubarOpen(reached, "click"),
    focus: { menu: reached, on: "first" },
    prevents: true,
  };
}

export function menubarDismissal(
  menu: number,
  state: MenubarState,
  holdsTheFocus: boolean,
): MenubarAnswer {
  if (state.open !== menu) return state;
  const closed = menubarClose(state);
  return holdsTheFocus ? { ...closed, focus: { menu, on: "target" } } : closed;
}
