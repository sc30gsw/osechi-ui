import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, merge, untrack } from "solid-js";
import type { MenubarEntry } from "#/src/create-menubar-state.ts";
import { MenubarMenuContext, useMenubar } from "#/src/menubar-context.ts";
import { menubarDismissal, menubarOpen } from "#/src/menubar-states.ts";
import { Menu, type MenuProps } from "#/src/menu.tsx";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";
import { isFlushing } from "#/src/shown-value.ts";

/** @public */
export type MenubarMenuProps = Omit<
  MenuProps,
  | "children"
  | "closeDelay"
  | "closeOnEscape"
  | "defaultOpened"
  | "disabled"
  | "menuItemTabIndex"
  | "onChange"
  | "onClose"
  | "onOpen"
  | "openDelay"
  | "opened"
  | "returnFocus"
  | "trapFocus"
  | "trigger"
> & {
  /** On unless `false`: Escape pressed in the menu closes it. Escape pressed on the target closes it whatever this is. */
  closeOnEscape?: boolean;
  /** The menu does not open, and its target looks and acts disabled. An open menu closes. It shows again once this is off, unless the pointer, a key or a command has reached the `Menubar` in between. */
  disabled?: boolean;
  /** The `tabindex` of every item, `-1` unless given. Tab pressed on an item closes the menu and leaves the Menubar whatever this is. */
  menuItemTabIndex?: -1 | 0;
  /** Moves focus into the menu when it opens, unless `keepMounted` is on. Tab still leaves the Menubar. */
  trapFocus?: boolean;
  /** `Menubar.Target` and `Menubar.Dropdown`. */
  children?: JSX.Element;
};

const defaults = defaultsOf<MenubarMenuProps>("MenubarMenu")({
  menuItemTabIndex: -1,
  trapFocus: false,
});

const atOnce = { duration: 0, exitDuration: 0 } as const;

/** @public */
export function MenubarMenu(rawProps: MenubarMenuProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menubar = useMenubar("Menubar.Menu");
  const bar = () => menubar.bar();
  const [entry, setEntry] = createSignal<MenubarEntry | undefined>(undefined);
  const index = createMemo(() =>
    bar()
      .entries()
      .findIndex((each) => each === entry()),
  );
  const opened = createMemo(() => index() !== -1 && bar().open() === index());
  const holdsTheFocus = () => entry()?.dropdown()?.contains(document.activeElement) === true;
  const takesTheFocus = () => {
    const { active, entries, wanted } = bar();
    const other = wanted()?.menu ?? (entry()?.isDisabled() ? active() : undefined);
    return (other === undefined ? entry() : entries()[other])?.target;
  };
  createEffect(
    () => !opened() && untrack(holdsTheFocus),
    (heldTheFocus) => {
      const isStillThere = document.activeElement === document.body || untrack(holdsTheFocus);
      if (heldTheFocus && isStillThere) untrack(takesTheFocus)?.focus({ preventScroll: true });
    },
  );
  const isKeyOfTheBar = (event: Event | undefined) =>
    event instanceof KeyboardEvent && event.key !== "Escape" && menubar.holds(event.target);
  const change = (next: boolean) =>
    untrack(() => {
      if (!isFlushing() && isKeyOfTheBar(window.event)) return;
      const now = bar().now();
      bar().follow(
        next ? menubarOpen(index(), "click") : menubarDismissal(index(), now, holdsTheFocus()),
      );
    });
  const given = merge(props, {
    get id() {
      return entry()?.id() ?? props.id;
    },
    get loop() {
      return props.loop ?? bar().loop();
    },
    get position() {
      return props.position ?? menubar.position();
    },
    get transitionProps() {
      return bar().switches() ? { ...props.transitionProps, ...atOnce } : props.transitionProps;
    },
    get unstyled() {
      return props.unstyled ?? menubar.unstyled();
    },
  });
  return (
    <MenubarMenuContext
      value={{ index, opened, disabled: () => props.disabled === true, setEntry }}
    >
      <Menu {...given} opened={opened()} onChange={change} returnFocus={false} trigger="click">
        {props.children}
      </Menu>
    </MenubarMenuContext>
  );
}

MenubarMenu.extend = extend<MenubarMenuProps>;
MenubarMenu.withProps = withProps(MenubarMenu);
