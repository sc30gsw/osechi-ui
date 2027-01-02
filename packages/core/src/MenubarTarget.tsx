import { buttonAttributes, disabledMark } from "#/src/button-behaviour.ts";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createEffect, untrack } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { textWithin } from "#/src/letter-search.ts";
import { useMenubar, useMenubarMenu } from "#/src/menubar-context.ts";
import { menubarEnter, menubarMove, menubarPress, menubarTargetKey } from "#/src/menubar-states.ts";
import { answerEscape } from "#/src/modal-escape.ts";
import { holdsAModifier } from "#/src/modifier-keys.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { usePopover } from "#/src/popover-context.ts";
import { targetNaming, targetSlot } from "#/src/popover-target.tsx";
import { stableClass } from "#/src/stable-class.ts";
import { shrinks, statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const isPressed = ":active:not([data-disabled])";
const mouse = "@media (hover: hover)";
const finger = "@media (pointer: coarse)";
const stillness = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      ":hover:not(:active, [data-disabled])": {
        default: null,
        [mouse]: tokens["--osechi-color-default"],
      },
      ":focus-visible:not(:active, [data-disabled])": tokens["--osechi-color-default"],
      "[data-expanded]:not(:active, [data-disabled])": tokens["--osechi-color-default"],
      [isPressed]: tokens["--osechi-color-default-hover"],
    },
    borderRadius: tokens["--osechi-radius-2xl"],
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    cursor: { default: tokens["--osechi-cursor-type"], "[data-disabled]": "not-allowed" },
    display: "inline-flex",
    flexShrink: 0,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    gap: "0.5rem",
    justifyContent: "center",
    lineHeight: 1.43,
    margin: 0,
    minHeight: { default: "2.25rem", [finger]: "2.75rem" },
    minWidth: { default: null, [finger]: "2.75rem" },
    opacity: { default: null, "[data-disabled]": statuses.disabledOpacity },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.flush,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    paddingBlock: "0.375rem",
    paddingInline: "0.75rem",
    touchAction: "manipulation",
    transform: { default: null, [isPressed]: shrinks.to97 },
    "--osechic-press-x": "50%",
    "--osechic-press-y": "50%",
    transitionDuration: "250ms",
    transitionProperty: { default: "transform", [stillness]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    whiteSpace: "nowrap",
  },
});

export type MenubarTargetProps = ElementProps<
  "button",
  typeof styles,
  {
    /** The arrow keys pass over the menu, and a press or the pointer does not open it. */
    disabled?: boolean;
    /** The name of the menu. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<MenubarTargetProps>("MenubarTarget")({});

const unnamed = {
  "aria-haspopup": undefined,
  "aria-expanded": undefined,
  "aria-controls": undefined,
} as const;

export function MenubarTarget(rawProps: MenubarTargetProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const menubar = useMenubar("Menubar.Target");
  const menu = useMenubarMenu("Menubar.Target");
  const popover = usePopover("Menubar.Target");
  const isDisabled = () => menu.disabled() || disabledMark(props) !== undefined;
  const isTabStop = () =>
    menu.index() === -1 ? !isDisabled() : menubar.bar().active() === menu.index();
  createEffect(
    () => [popover.floating.target(), menubar.bar()] as const,
    ([target, bar]) => {
      if (!(target instanceof HTMLElement)) return;
      const entry = {
        target,
        dropdown: popover.floating.dropdown,
        isDisabled,
        isShut: menu.disabled,
        id: () => (typeof props.id === "string" ? props.id : undefined),
      };
      menu.setEntry(entry);
      return bar.add(entry);
    },
  );
  const { root } = popover.behaviour.bind(
    createParts("MenubarTarget", styles, props, {
      keep: ["children", "disabled", "id"],
      mod: () => ({
        disabled: menu.disabled() ? true : disabledMark(props),
        expanded: menu.opened(),
        "menubar-target": true,
      }),
      fallback: { "aria-disabled": () => (isDisabled() ? "true" : undefined) },
      carried: menubar.carried({ root: "target" }),
    }),
    { root: targetSlot(popover) },
  );
  let byTouch = false;
  const naming = targetNaming(popover, () => "menu");
  const goTo = (found: HTMLElement) => {
    const bar = menubar.bar();
    const reached = bar.entries().findIndex(({ target }) => target === found);
    if (reached !== -1) bar.follow(menubarMove(reached, bar.now()));
  };
  const keyPressed = (event: KeyboardEvent) => {
    if (event.defaultPrevented || isDisabled()) return;
    menubar.staysOpen();
    const bar = menubar.bar();
    const before = bar.now();
    if (!holdsAModifier(event) || event.key === "Tab") {
      const answer = menubarTargetKey(menu.index(), event.key, before, menubar.layout());
      if (answer.prevents) event.preventDefault();
      if (event.key === "Escape" && before.open !== answer.open) answerEscape(event);
      bar.follow(answer);
      if (answer.prevents) return;
    }
    const enabledTargets = bar
      .entries()
      .filter((entry) => !entry.isDisabled())
      .map(({ target }) => target);
    const found = menubar.letters.find(event, enabledTargets, textWithin);
    if (found === undefined) return;
    event.preventDefault();
    goTo(found);
  };
  return (
    <button
      {...root}
      {...buttonAttributes({ component: "button" }, props.type)}
      {...(popover.look.withRoles ? naming : unnamed)}
      id={props.id ?? (popover.look.withRoles ? naming.id : undefined)}
      disabled={props.disabled || menu.disabled()}
      role="menuitem"
      tabindex={isTabStop() ? 0 : -1}
      onClick={(event) => {
        callHandler(props.onClick, event);
        menubar.staysOpen();
        const bar = menubar.bar();
        if (!untrack(isDisabled)) bar.follow(menubarPress(untrack(menu.index), bar.now()));
      }}
      onPointerEnter={(event) => {
        callHandler(props.onPointerEnter, event);
        byTouch = event.pointerType === "touch";
      }}
      onMouseEnter={(event) => {
        callHandler(props.onMouseEnter, event);
        if (byTouch || untrack(isDisabled)) return;
        menubar.staysOpen();
        const bar = menubar.bar();
        bar.follow(
          menubarEnter(
            untrack(menu.index),
            bar.now(),
            menubar.trigger(),
            menubar.holds(document.activeElement),
          ),
        );
      }}
      onMouseLeave={(event) => {
        callHandler(props.onMouseLeave, event);
        menubar.closesSoon();
      }}
      onFocus={(event) => {
        callHandler(props.onFocus, event);
        const bar = menubar.bar();
        const now = bar.now();
        const index = untrack(menu.index);
        if (now.active !== index && !untrack(isDisabled)) bar.follow({ ...now, active: index });
      }}
      onKeyDown={(event) => {
        callHandler(props.onKeyDown, event);
        untrack(() => keyPressed(event));
      }}
    >
      {props.children}
    </button>
  );
}

MenubarTarget.classes = { root: stableClass("MenubarTarget", "root") };
MenubarTarget.extend = extend<MenubarTargetProps>;
MenubarTarget.withProps = withProps(MenubarTarget);
