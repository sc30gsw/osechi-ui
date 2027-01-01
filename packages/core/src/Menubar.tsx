import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createMutationObserver } from "@osechi/primitives";
import { createMemo, untrack } from "solid-js";
import { createDelayedHover } from "#/src/create-delayed-hover.ts";
import { barOf, type MenubarController } from "#/src/create-menubar.ts";
import { createMenubarState } from "#/src/create-menubar-state.ts";
import type { FloatingPosition } from "#/src/floating-position.ts";
import { giveRef } from "#/src/give-ref.ts";
import { isRTL } from "#/src/headless.ts";
import { MenubarContext, type MenubarPart } from "#/src/menubar-context.ts";
import { MenubarDropdown } from "#/src/MenubarDropdown.tsx";
import { MenubarMenu } from "#/src/menubar-menu.tsx";
import { createLetterSearch } from "#/src/letter-search.ts";
import { menubarDismissal, type MenubarOpenSource } from "#/src/menubar-states.ts";
import { MenubarTarget } from "#/src/MenubarTarget.tsx";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "flex",
    gap: "0.125rem",
  },
});

const closeDelay = 120;

export type MenubarProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What `createMenubar` returned, to open, close and focus the menus from outside. It holds which one is open, so `openIndex`, `defaultOpenIndex`, `onOpenChange` and `loop` given here do nothing. */
    controller?: MenubarController;
    /** The place of the open menu, counted from `0`, or `null` when none is. Giving it makes the Menubar controlled: it changes only when this does, and `onOpenChange` asks for the change. */
    openIndex?: number | null;
    /** The open menu at the start while `openIndex` is not given. */
    defaultOpenIndex?: number | null;
    /** Called with the place of the menu that opens, or `null` when the open one closes. */
    onOpenChange?: (index: number | null) => void;
    /** What opens a menu while none is open: a press on its target, or the pointer on it. Once one is open, the pointer on another target opens that one instead. */
    trigger?: MenubarOpenSource;
    /** Whether the arrow keys go from the last menu to the first, and back, and from the last item of a menu to its first. The `loop` of a `Menubar.Menu` comes first for its items. */
    loop?: boolean;
    /** The side of its target each menu is on, and the end it lines up with. */
    position?: FloatingPosition;
    /** The `Menubar.Menu`s. */
    children?: JSX.Element;
  },
  Exclude<MenubarPart, "root">
>;

const defaults = defaultsOf<MenubarProps>("Menubar")({
  loop: true,
  position: "bottom-start",
  trigger: "click",
});

export function Menubar(rawProps: MenubarProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const own = createMenubarState(props);
  const bar = createMemo(() => (props.controller ? barOf(props.controller) : own));
  const now = () => untrack(bar);
  now();
  const order = createMutationObserver<HTMLDivElement>(() => now().sort(), {
    childList: true,
    subtree: true,
  });
  let element: HTMLElement | undefined;
  const isIn = (node: EventTarget | null, part: HTMLElement | undefined) =>
    node instanceof Node && part?.contains(node) === true;
  const hover = createDelayedHover({
    open: () => undefined,
    close: () => {
      const state = now().now();
      if (state.open === null) return;
      const list = untrack(now().entries)[state.open]?.dropdown;
      const holdsTheFocus = isIn(document.activeElement, list && untrack(list));
      now().follow(menubarDismissal(state.open, state, holdsTheFocus));
    },
    closeDelay,
  });
  const { root } = createParts("Menubar", styles, props, {
    keep: [
      "children",
      "controller",
      "defaultOpenIndex",
      "loop",
      "onOpenChange",
      "openIndex",
      "position",
      "trigger",
    ],
    mod: () => ({ menubar: true }),
  });
  return (
    <div
      {...root}
      ref={(mounted) => {
        element = mounted;
        order(mounted);
        giveRef(props.ref, mounted);
      }}
      role={props.role ?? "menubar"}
      aria-orientation="horizontal"
    >
      <MenubarContext
        value={{
          bar,
          trigger: () => props.trigger,
          position: () => props.position,
          unstyled: () => props.unstyled,
          layout: () => now().layout(element !== undefined && isRTL(element)),
          holds: (node) =>
            isIn(node, element) ||
            untrack(now().entries).some(({ dropdown }) => isIn(node, untrack(dropdown))),
          staysOpen: hover.clearTimeouts,
          closesSoon: () => {
            if (untrack(() => props.trigger) === "hover") hover.closeDropdown();
          },
          letters: createLetterSearch({ startsAgain: true }),
          carried: carrierOf("Menubar", props, theme, { passesUnstyled: true }),
        }}
      >
        {props.children}
      </MenubarContext>
    </div>
  );
}

Menubar.Menu = MenubarMenu;
Menubar.Target = MenubarTarget;
Menubar.Dropdown = MenubarDropdown;
Menubar.classes = {
  root: stableClass("Menubar", "root"),
  target: stableClass("Menubar", "target"),
};
Menubar.extend = extend<MenubarProps>;
Menubar.withProps = withProps(Menubar);
