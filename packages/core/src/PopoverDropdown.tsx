import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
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
import { isNoTab } from "#/src/headless.ts";
import { answerEscape } from "#/src/modal-escape.ts";
import { usePopover } from "#/src/popover-context.ts";
import { popoverDropdownVariables } from "#/src/PopoverDropdown.variables.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    "--layer-start-opacity": "initial",
    "--layer-start-transform": "initial",
    "--popover-radius": "initial",
    "--popover-shadow": "initial",
    "--osechi-field-fill": "100%",
    "--osechi-field-shadow": "none",
    backgroundColor: tokens["--osechi-color-overlay"],
    borderColor: tokens["--osechi-color-border"],
    borderRadius: `var(--popover-radius, var(${defaultRadius.property}, ${tokens["--osechi-radius-xl"]}))`,
    borderStyle: "solid",
    borderWidth: "1px",
    boxShadow: `var(--popover-shadow, ${tokens["--osechi-shadow-md"]})`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    opacity: {
      default: "var(--layer-in-opacity, 1)",
      "[data-starting-style]": "var(--layer-start-opacity, var(--layer-out-opacity, 1))",
      "[data-ending-style]": "var(--layer-out-opacity, 1)",
    },
    outline: {
      default: null,
      ":focus": "none",
    },
    overflow: "visible",
    padding: tokens["--osechi-spacing-md"],
    transform: {
      default: "var(--layer-in-transform, none)",
      "[data-starting-style]": "var(--layer-start-transform, var(--layer-out-transform, none))",
      "[data-ending-style]": "var(--layer-out-transform, none)",
    },
    transformOrigin: {
      default: "var(--layer-in-transform-origin, center)",
      "[data-starting-style]": "var(--layer-out-transform-origin, center)",
      "[data-ending-style]": "var(--layer-out-transform-origin, center)",
    },
    transitionDelay: {
      default: "var(--layer-enter-delay, 0ms)",
      "[data-ending-style]": "var(--layer-exit-delay, 0ms)",
    },
    transitionDuration: {
      default: "var(--layer-enter-duration, 0ms)",
      "[data-ending-style]": "var(--layer-exit-duration, 0ms)",
    },
    transitionProperty: "var(--layer-transition-property, none)",
    transitionTimingFunction: "var(--layer-timing-function, ease)",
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

type PlacedByPopover = {
  m?: never;
  mx?: never;
  my?: never;
  mt?: never;
  mb?: never;
  ml?: never;
  mr?: never;
  ms?: never;
  me?: never;
  mis?: never;
  mie?: never;
  pos?: never;
  inset?: never;
  top?: never;
  left?: never;
  bottom?: never;
  right?: never;
};

export type PopoverDropdownProps = ElementProps<"div", typeof styles, PlacedByPopover>;

const defaults = defaultsOf<PopoverDropdownProps>(popoverDropdownVariables)({});

export function PopoverDropdown(rawProps: PopoverDropdownProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const popover = usePopover("Popover.Dropdown");
  popover.nameDropdown(() => (typeof props.id === "string" ? props.id : undefined));
  const { root, part } = popover.behaviour.bind(
    createParts(popoverDropdownVariables, styles, props, {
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
        return props.w === undefined ? { ...kept, width } : kept;
      },
      hiddenByStyle: popover.hiddenByStyle,
      fallback: { "aria-labelledby": popover.nameOf(() => props["aria-label"]) },
      carried: popover.carried({ root: "dropdown", arrow: "arrow" }),
    }),
    {
      root: {
        slot: "content",
        ours: ["aria-labelledby"],
        own: { ref: popover.setDropdown, onKeyDown: popover.keyPressed },
        props: popover.contentProps,
        hears: isNoTab,
        bindsInThePage: {},
      },
    },
  );
  const arrow = part("arrow", () => ({ style: popover.arrowStyle() }));
  const named = () => popover.look.withRoles;
  const naming = {
    get id() {
      return named() ? (props.id ?? popover.dropdownId()) : props.id;
    },
    get role() {
      return named() ? root.role : props.role;
    },
    get tabindex() {
      return named() ? root.tabindex : props.tabindex;
    },
    get "aria-labelledby"() {
      return named() ? root["aria-labelledby"] : props["aria-labelledby"];
    },
  };
  const heard = (event: KeyboardEvent) => {
    const prevented = event.defaultPrevented;
    callHandler(root.onKeyDown, event);
    if (!prevented && event.defaultPrevented) answerEscape(event);
  };
  return (
    <OptionalPortal {...popover.look.portalProps} withinPortal={popover.look.withinPortal}>
      <Show when={popover.mountsDropdown()}>
        <div {...root} {...naming} onKeyDown={heard}>
          {props.children}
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
