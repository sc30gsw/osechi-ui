import type { JSX } from "@solidjs/web";
import { createEffect, createMemo, createSignal, merge, untrack } from "solid-js";
import type { MenubarEntry } from "#/src/create-menubar-state.ts";
import { MenubarMenuContext, useMenubar } from "#/src/menubar-context.ts";
import { menubarDismissal, menubarOpen } from "#/src/menubar-states.ts";
import { Menu, type MenuProps } from "#/src/menu.tsx";
import { defaultsOf, extend, withDefaults, withProps } from "#/src/parts.ts";

/** @public */
export type MenubarMenuProps = Omit<
  MenuProps,
  | "children"
  | "closeDelay"
  | "defaultOpened"
  | "onChange"
  | "onClose"
  | "onOpen"
  | "openDelay"
  | "opened"
  | "returnFocus"
  | "trigger"
> & {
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
  createEffect(
    () =>
      !opened() &&
      untrack(() => {
        const wanted = bar().wanted();
        return wanted === undefined && holdsTheFocus();
      }),
    (leavesTheFocus) => {
      const { activeElement } = document;
      const isStillThere = activeElement === document.body || untrack(holdsTheFocus);
      if (leavesTheFocus && isStillThere) untrack(entry)?.target.focus({ preventScroll: true });
    },
  );
  const isKeyOfTheBar = (event: Event | undefined) =>
    event instanceof KeyboardEvent && event.key !== "Escape" && menubar.holds(event.target);
  const change = (next: boolean) =>
    untrack(() => {
      if (isKeyOfTheBar(window.event)) return;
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
    <MenubarMenuContext value={{ index, opened, setEntry }}>
      <Menu {...given} opened={opened()} onChange={change} returnFocus={false} trigger="click">
        {props.children}
      </Menu>
    </MenubarMenuContext>
  );
}

MenubarMenu.extend = extend<MenubarMenuProps>;
MenubarMenu.withProps = withProps(MenubarMenu);
