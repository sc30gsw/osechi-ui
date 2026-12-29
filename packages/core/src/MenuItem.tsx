import * as stylex from "@stylexjs/stylex";
import { dynamic, type JSX, type ValidComponent } from "@solidjs/web";
import { children, Show, untrack } from "solid-js";
import { buttonAttributes, buttonType, disabledMark } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { ColorOption, OsechiColor } from "#/src/colors.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import { isGiven } from "#/src/is-given.ts";
import { keepsTheFocus } from "#/src/keeps-the-focus.ts";
import { useMenu } from "#/src/menu-context.ts";
import {
  createParts,
  defaultsOf,
  extend,
  type PolymorphicProps,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { variantColors } from "#/src/variant-colors.stylex.ts";

const enabled = ":not([data-disabled])";
const mouse = "@media (hover: hover)";
const finger = "@media (pointer: coarse)";
const stillness = "@media (prefers-reduced-motion: reduce)";
const filled = '[data-variant="filled"]';
const tinted = '[data-variant="subtle"][data-with-color]';

const styles = stylex.create({
  root: {
    "--menu-item-color": {
      default: tokens["--osechi-color-text"],
      [tinted]: variantColors.color,
      [`${filled}[data-with-color]`]: "var(--osechic-shade-9)",
    },
    "--menu-item-description-color": {
      default: tokens["--osechi-color-muted"],
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-hover-color)" },
      [`${enabled}:focus`]: "var(--menu-item-hover-color)",
      [`${enabled}:active`]: "var(--menu-item-hover-color)",
    },
    "--menu-item-hover": {
      default: tokens["--osechi-color-default"],
      [tinted]: variantColors.hover,
      [filled]: variantColors.background,
    },
    "--menu-item-hover-color": {
      default: tokens["--osechi-color-text"],
      [tinted]: variantColors.color,
      [filled]: variantColors.color,
    },
    "--menu-item-ring": {
      default: focusRing.color,
      [tinted]: variantColors.color,
      [filled]: variantColors.color,
    },
    WebkitTapHighlightColor: "transparent",
    WebkitUserSelect: "none",
    alignItems: "center",
    appearance: "none",
    backgroundColor: {
      default: "transparent",
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-hover)" },
      [`${enabled}:focus`]: "var(--menu-item-hover)",
      [`${enabled}:active`]: "var(--menu-item-hover)",
    },
    borderRadius: tokens["--osechi-radius-2xl"],
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: {
      default: "var(--menu-item-color)",
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-hover-color)" },
      [`${enabled}:focus`]: "var(--menu-item-hover-color)",
      [`${enabled}:active`]: "var(--menu-item-hover-color)",
    },
    cursor: { default: tokens["--osechi-cursor-type"], "[data-disabled]": "not-allowed" },
    display: "flex",
    font: "inherit",
    fontSize: tokens["--osechi-font-size-sm"],
    gap: "0.75rem",
    lineHeight: 1.43,
    marginTop: { default: 0, ":not(:first-child)": "0.125rem" },
    minHeight: { default: "2.25rem", [finger]: "2.5rem" },
    opacity: { default: null, "[data-disabled]": statuses.disabledOpacity },
    outlineColor: {
      default: focusRing.color,
      [`${enabled}:hover`]: { default: null, [mouse]: "var(--menu-item-ring)" },
      [`${enabled}:focus`]: "var(--menu-item-ring)",
      [`${enabled}:active`]: "var(--menu-item-ring)",
    },
    outlineOffset: focusRing.inside,
    outlineStyle: { default: "none", ":focus-visible": "solid" },
    outlineWidth: focusRing.width,
    overflowWrap: "break-word",
    paddingBlock: "0.375rem",
    paddingInline: "0.625rem",
    textAlign: "start",
    textDecoration: "none",
    touchAction: "manipulation",
    transform: { default: null, [`${enabled}:active`]: "scale(0.98)" },
    transitionDuration: "250ms",
    transitionProperty: { default: "transform", [stillness]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    userSelect: "none",
    width: "100%",
  },
  body: { flexGrow: 1, minWidth: 0 },
  label: { flexGrow: 1, minWidth: 0 },
  description: {
    backgroundColor: "transparent",
    color: "var(--menu-item-description-color)",
    fontSize: tokens["--osechi-font-size-xs"],
    lineHeight: 1.4,
  },
  section: { alignItems: "center", display: "flex", flexShrink: 0, justifyContent: "center" },
});

export type MenuItemProps<T extends ValidComponent = "button"> = PolymorphicProps<
  T,
  typeof styles,
  {
    /** The colour of the text, and of the ground under the pointer: a palette, a palette's shade or any CSS colour. */
    color?: OsechiColor;
    /** Whether a press on the item closes the Menu, over the Menu's `closeOnItemClick`. */
    closeMenuOnClick?: boolean;
    /** Text under the label. */
    description?: JSX.Element;
    /** The arrow keys pass over a disabled item, and a press on it does nothing. */
    disabled?: boolean;
    leftSection?: JSX.Element;
    rightSection?: JSX.Element;
    /** The label. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<MenuItemProps>("MenuItem")({ component: "button" });

export function MenuItem<T extends ValidComponent = "button">(props: MenuItemProps<T>): JSX.Element;
export function MenuItem(props: MenuItemProps): JSX.Element;
export function MenuItem(rawProps: MenuItemProps) {
  const props = withDefaults(defaults, rawProps);
  const menu = useMenu("Menu.Item");
  const left = children(() => props.leftSection);
  const right = children(() => props.rightSection);
  const description = children(() => props.description);
  const label = children(() => props.children);
  const color = {
    variants: [],
    get default() {
      return menu.variant() === "filled" ? ("filled" as const) : ("subtle" as const);
    },
  } satisfies ColorOption;
  const isOff = () =>
    disabledMark(props) !== undefined || String(props["aria-disabled"]) === "true";
  const { root, part } = createParts("MenuItem", styles, props, {
    keep: [
      "children",
      "closeMenuOnClick",
      "color",
      "description",
      "disabled",
      "leftSection",
      "rightSection",
    ],
    color,
    mod: () => ({ disabled: disabledMark(props), "with-color": isGiven(props.color) }),
    fallback: {
      "aria-disabled": () => (disabledMark(props) === undefined ? undefined : "true"),
    },
    carried: menu.carried({
      root: "item",
      body: "itemBody",
      description: "itemDescription",
      label: "itemLabel",
      section: "itemSection",
    }),
  });
  const pressed = (event: MouseEvent) => {
    if (untrack(isOff)) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    callHandler(props.onClick, event);
    if (untrack(() => props.closeMenuOnClick ?? menu.closeOnItemClick())) menu.ask("item-press");
  };
  const Root = dynamic(() => props.renderRoot ?? props.component);
  const Label = () => (
    <Show when={rendersSomething(label())}>
      <div {...part("label")} data-menu-item-label="">
        {label()}
      </div>
    </Show>
  );
  return (
    <Root
      {...root}
      {...buttonAttributes(props, buttonType(props), { disabled: props.disabled })}
      data-menu-item=""
      role="menuitem"
      tabindex={menu.itemTabIndex()}
      onClick={pressed}
      onMouseDown={keepsTheFocus(() => props.onMouseDown)}
    >
      <Show when={rendersSomething(left())}>
        <div {...part("section")} data-position="left">
          {left()}
        </div>
      </Show>
      <Show when={rendersSomething(description())} fallback={<Label />}>
        <div {...part("body")}>
          <Label />
          <div {...part("description")}>{description()}</div>
        </div>
      </Show>
      <Show when={rendersSomething(right())}>
        <div {...part("section")} data-position="right">
          {right()}
        </div>
      </Show>
    </Root>
  );
}

MenuItem.classes = {
  root: stableClass("MenuItem", "root"),
  body: stableClass("MenuItem", "body"),
  description: stableClass("MenuItem", "description"),
  label: stableClass("MenuItem", "label"),
  section: stableClass("MenuItem", "section"),
};
MenuItem.extend = extend<MenuItemProps>;
const generic: <T extends ValidComponent = "button">(props: MenuItemProps<T>) => JSX.Element =
  MenuItem;
MenuItem.withProps = withProps(generic);
