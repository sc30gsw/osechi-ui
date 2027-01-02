import { type Accessor, latest } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createMenubarState, type MenubarBar } from "#/src/create-menubar-state.ts";
import {
  menubarClose,
  menubarMove,
  menubarOpen,
  type MenubarOpenSource,
  menubarStep,
} from "#/src/menubar-states.ts";

/** @public */
export type MenubarOptions = {
  /** The place of the open menu, counted from `0`, or `null` when none is. While it is given, the app keeps it and `onOpenChange` asks it for each change. */
  openIndex?: MaybeAccessor<number | null | undefined>;
  /** The open menu at the start when no `openIndex` is given. */
  defaultOpenIndex?: number | null;
  /** Called with the place of the menu that opens, or `null` when the open one closes. */
  onOpenChange?: (index: number | null) => void;
  /** Whether the arrow keys go from the last menu to the first, and back, and from the last item of a menu to its first. The `loop` of a `Menubar.Menu` comes first for its items. On unless `false`. */
  loop?: MaybeAccessor<boolean | undefined>;
};

/** @public */
export type MenubarController = {
  /** The place of the open menu, or `null`. */
  readonly openIndex: Accessor<number | null>;
  /** The place of the menu that Tab reaches: the open one, else the one that had the focus last, else the first that is not disabled. */
  readonly activeIndex: Accessor<number>;
  readonly loop: Accessor<boolean>;
  /** The same as `openIndex` at the call, before the page has updated and without being tracked. */
  readonly getOpenIndex: () => number | null;
  /** The same as `activeIndex` at the call, before the page has updated and without being tracked. */
  readonly getActiveIndex: () => number;
  /** Opens a menu in place of the open one, or closes it with `null`. */
  readonly setOpenIndex: (index: number | null) => void;
  /** Makes a menu the one that Tab reaches, and leaves the focus where it is. Does nothing for a disabled menu or while a menu is open. */
  readonly setActiveIndex: (index: number) => void;
  /** Opens a menu. With `"hover"` the next press on its target keeps it open; otherwise that press closes it. */
  readonly openMenu: (index: number, source?: MenubarOpenSource) => void;
  readonly closeMenu: () => void;
  readonly toggleMenu: (index: number, source?: MenubarOpenSource) => void;
  /** Focuses the target of a menu. While another menu is open it opens this one instead. */
  readonly focusMenu: (index: number) => void;
  /** Goes to the next menu that is not disabled as `focusMenu` does. */
  readonly focusNextMenu: () => void;
  readonly focusPreviousMenu: () => void;
  readonly focusFirstMenu: () => void;
  readonly focusLastMenu: () => void;
  /** Focuses the first item of an open menu, or the last, once the menu shows one. Call it after `openMenu`. */
  readonly focusMenuItem: (index: number, position?: "first" | "last") => void;
  readonly isMenuOpen: (index: number) => boolean;
  /** How many menus the `Menubar` shows. */
  readonly getMenuCount: () => number;
  /** The places of the menus that are not disabled. */
  readonly getEnabledIndexes: () => number[];
  /** What the next press on the target of the open menu does: with `"hover"` it keeps the menu open, and with `"click"` it closes it. It is `"hover"` after the pointer comes to the target under `trigger="hover"`, or after `openMenu` or `toggleMenu` is given `"hover"`. `null` while none is open. */
  readonly getOpenSource: () => MenubarOpenSource | null;
};

const bars = new WeakMap<object, MenubarBar>();

export function barOf(controller: MenubarController): MenubarBar {
  const bar = bars.get(controller);
  if (bar === undefined) {
    throw new Error("Give Menubar the controller that createMenubar returned, not a copy of it.");
  }
  return bar;
}

/**
 * Holds which menu of a `Menubar` is open and which one Tab reaches. Give what it returns to a
 * `Menubar` as `controller`, so that code outside it can open, close and focus the menus. The
 * `Menubar` then takes no `openIndex`, `defaultOpenIndex`, `onOpenChange` or `loop` of its own. A
 * menu is named by its place in the bar, counted from `0`. A command called after another one
 * builds on it, and none moves the focus until a `Menubar` shows the menu.
 *
 * ```tsx
 * const bar = createMenubar({ loop: false });
 * return (
 *   <>
 *     <Button onClick={() => bar.openMenu(0)}>Open the first menu</Button>
 *     <Menubar controller={bar}>…</Menubar>
 *   </>
 * );
 * ```
 * @public
 */
export function createMenubar(options: MenubarOptions = {}): MenubarController {
  const bar = createMenubarState({
    get openIndex() {
      return access(options.openIndex);
    },
    get defaultOpenIndex() {
      return options.defaultOpenIndex;
    },
    onOpenChange: (index) => options.onOpenChange?.(index),
    get loop() {
      return access(options.loop);
    },
  });
  const openMenu = (index: number, source: MenubarOpenSource = "click") =>
    bar.follow(menubarOpen(index, source));
  const closeMenu = () => bar.follow(menubarClose(bar.now()));
  const step = (key: "ArrowLeft" | "ArrowRight" | "Home" | "End") => {
    const now = bar.now();
    const reached = menubarStep(now.active, key, bar.layout(false));
    if (reached !== undefined) bar.follow(menubarMove(reached, now));
  };
  const controller: MenubarController = {
    openIndex: () => latest(bar.open),
    activeIndex: () => latest(bar.active),
    loop: bar.loop,
    getOpenIndex: () => bar.now().open,
    getActiveIndex: () => bar.now().active,
    setOpenIndex: (index) => (index === null ? closeMenu() : openMenu(index)),
    setActiveIndex: (index) => {
      const now = bar.now();
      if (now.open === null && !bar.disabledNow()[index]) bar.follow({ ...now, active: index });
    },
    openMenu,
    closeMenu,
    toggleMenu: (index, source) =>
      bar.now().open === index ? closeMenu() : openMenu(index, source),
    focusMenu: (index) => bar.follow(menubarMove(index, bar.now())),
    focusNextMenu: () => step("ArrowRight"),
    focusPreviousMenu: () => step("ArrowLeft"),
    focusFirstMenu: () => step("Home"),
    focusLastMenu: () => step("End"),
    focusMenuItem: (index, position = "first") => {
      const now = bar.now();
      if (now.open === index) bar.follow({ ...now, focus: { menu: index, on: position } });
    },
    isMenuOpen: (index) => latest(bar.open) === index,
    getMenuCount: () => bar.disabledNow().length,
    getEnabledIndexes: () =>
      bar.disabledNow().flatMap((isDisabled, index) => (isDisabled ? [] : [index])),
    getOpenSource: () => bar.now().source,
  };
  bars.set(controller, bar);
  return controller;
}
