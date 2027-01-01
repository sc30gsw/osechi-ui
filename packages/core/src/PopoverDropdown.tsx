import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { Show } from "solid-js";
import { callHandler } from "#/src/call-handler.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { fieldOnASurface } from "#/src/field-ground.stylex.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { floatingLayerLook } from "#/src/floating-layer-look.ts";
import { isNoTab } from "#/src/headless.ts";
import { answerEscape } from "#/src/modal-escape.ts";
import { usePopover } from "#/src/popover-context.ts";
import type { PlacedByPopover } from "#/src/placed-by-popover.ts";
import { popoverDropdownVariables } from "#/src/PopoverDropdown.variables.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const forcedColors = "@media (forced-colors: active)";
const edge = "0.0625rem solid CanvasText";

const own = stylex.create({
  root: {
    "--popover-radius": "initial",
    "--popover-shadow": "initial",
    "--osechi-input-fill": fieldOnASurface.fill,
    "--osechi-input-edge": fieldOnASurface.edge,
    "--osechi-input-grey-ground": fieldOnASurface.grey,
    backgroundColor: tokens["--osechi-color-overlay"],
    borderRadius: `var(--popover-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-3xl"]})))`,
    boxShadow: `var(--popover-shadow, ${tokens["--osechi-shadow-md"]})`,
    boxSizing: "border-box",
    color: tokens["--osechi-color-text"],
    outline: {
      default: null,
      ":focus": { default: "none", [forcedColors]: edge },
      [forcedColors]: edge,
    },
    overflow: "visible",
    padding: tokens["--osechi-spacing-md"],
  },
  arrow: {
    backgroundColor: { default: "inherit", [forcedColors]: "CanvasText" },
    boxSizing: "border-box",
    zIndex: 1,
  },
});

const styles = withSharedLook(floatingLayerLook, own);

export type PopoverDropdownProps = ElementProps<"div", typeof styles, PlacedByPopover>;

const defaults = defaultsOf<PopoverDropdownProps>(popoverDropdownVariables)({});

export function PopoverDropdown(rawProps: PopoverDropdownProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const popover = usePopover("Popover.Dropdown");
  popover.nameDropdown(() => (typeof props.id === "string" ? props.id : undefined));
  const name = popover.nameOf(() => props["aria-label"]);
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
      fallback: {
        "aria-labelledby": () => (popover.look.withRoles ? name() : undefined),
      },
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
      return props.role ?? (named() ? root.role : undefined);
    },
    get tabindex() {
      return props.tabindex ?? (named() ? root.tabindex : undefined);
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
