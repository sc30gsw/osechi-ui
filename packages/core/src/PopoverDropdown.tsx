import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { merge, Show } from "solid-js";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { isNoTab } from "#/src/popover-base.ts";
import { usePopover } from "#/src/popover-context.ts";
import { popoverDropdownVariables } from "#/src/PopoverDropdown.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--popover-radius": "initial",
    "--popover-shadow": "initial",
    backgroundColor: tokens["--osechi-color-overlay"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: `var(--popover-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-xl"]}))`,
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: `var(--popover-shadow, ${tokens["--osechi-shadow-md"]})`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    opacity: {
      default: "var(--popover-in-opacity, 1)",
      "[data-starting-style]": "var(--popover-out-opacity, 1)",
      "[data-ending-style]": "var(--popover-out-opacity, 1)",
    },
    outline: {
      default: null,
      ":focus": "none",
    },
    overflow: "visible",
    padding: tokens["--osechi-spacing-md"],
    transform: {
      default: "var(--popover-in-transform, none)",
      "[data-starting-style]": "var(--popover-out-transform, none)",
      "[data-ending-style]": "var(--popover-out-transform, none)",
    },
    transformOrigin: {
      default: "var(--popover-in-transform-origin, center)",
      "[data-starting-style]": "var(--popover-out-transform-origin, center)",
      "[data-ending-style]": "var(--popover-out-transform-origin, center)",
    },
    transitionDelay: {
      default: "var(--popover-enter-delay, 0ms)",
      "[data-ending-style]": "var(--popover-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--popover-enter-duration, 0ms)",
      "[data-ending-style]": "var(--popover-exit-duration, 0ms)",
    },
    transitionProperty: "var(--popover-transition-property, none)",
    transitionTimingFunction: "var(--popover-timing-function, ease)",
  },
  arrow: {
    backgroundColor: "inherit",
    borderColor: tokens["--osechi-color-border"],
    borderStyle: "solid",
    borderWidth: "1px",
    boxSizing: "border-box",
    zIndex: 1,
  },
});

export type PopoverDropdownProps = ElementProps<"div", typeof styles>;

const defaults = defaultsOf<PopoverDropdownProps>(popoverDropdownVariables)({});

export function PopoverDropdown(rawProps: PopoverDropdownProps): JSX.Element {
  const given = withDefaults(defaults, rawProps);
  const popover = usePopover("Popover.Dropdown");
  popover.nameDropdown(() => (typeof given.id === "string" ? given.id : undefined));
  const parts = createParts(popoverDropdownVariables, styles, given, {
    keep: ["children", "id"],
    variables: {
      "popover-radius": () => popover.look.radius,
      "popover-shadow": () => popover.look.shadow,
    },
    mod: () => ({
      position: popover.floating.position(),
      variant: popover.look.variant,
    }),
    keptStyle: () => {
      const { width, ...kept } = popover.dropdownStyle();
      return given.w === undefined ? { ...kept, width } : kept;
    },
    hiddenByStyle: popover.hiddenByStyle,
    fallback: { "aria-labelledby": popover.nameOf(() => given["aria-label"]) },
    carried: popover.carried({ root: "dropdown", arrow: "arrow" }),
  });
  const { root } = popover.behaviour.bind(parts, {
    root: {
      slot: "content",
      ours: ["aria-labelledby"],
      own: { ref: popover.setDropdown, onKeyDown: popover.keyPressed },
      props: popover.contentProps,
      hears: isNoTab,
    },
  });
  const named = () => popover.look.withRoles;
  const dropdown = merge(root, {
    get id() {
      return named() ? (given.id ?? popover.dropdownId()) : given.id;
    },
    get role() {
      return named() ? root.role : given.role;
    },
    get tabindex() {
      return named() ? root.tabindex : given.tabindex;
    },
    get "aria-labelledby"() {
      return named() ? root["aria-labelledby"] : given["aria-labelledby"];
    },
  });
  const arrow = parts.part("arrow", () => ({ style: popover.arrowStyle() }));
  return (
    <OptionalPortal {...popover.look.portalProps} withinPortal={popover.look.withinPortal}>
      <Show when={popover.mountsDropdown()}>
        <div {...dropdown}>
          {given.children}
          <Show when={popover.look.withArrow}>
            <div role="presentation" {...arrow} />
          </Show>
        </div>
      </Show>
    </OptionalPortal>
  );
}

PopoverDropdown.classes = {
  root: stableClass("PopoverDropdown", "root"),
  arrow: stableClass("PopoverDropdown", "arrow"),
};
PopoverDropdown.extend = extend<PopoverDropdownProps>;
PopoverDropdown.withProps = withProps(PopoverDropdown);
