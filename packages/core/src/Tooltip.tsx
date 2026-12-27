import * as stylex from "@stylexjs/stylex";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { isServer, type JSX } from "@solidjs/web";
import { children, createMemo, Show, untrack } from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { attachProps, soleOf } from "#/src/sole-element.ts";
import { stableClass } from "#/src/stable-class.ts";
import { tokens } from "#/src/tokens.stylex.ts";
import { createTooltipBase, tooltipDefaults, type TooltipOwnProps } from "#/src/tooltip-base.ts";
import { TooltipGroup } from "#/src/tooltip-group.tsx";
import { type PlacedByTheTooltip, wrappedWidth } from "#/src/tooltip-look.ts";
import { tooltipVariables } from "#/src/Tooltip.variables.ts";
import { TooltipFloating } from "#/src/TooltipFloating.tsx";

const styles = stylex.create({
  root: {
    "--tooltip-bg": "initial",
    "--tooltip-color": "initial",
    "--tooltip-radius": "initial",
    backgroundColor: `var(--tooltip-bg, ${tokens["--osechi-color-overlay"]})`,
    borderRadius: `var(--tooltip-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-xl"]})))`,
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    color: `var(--tooltip-color, ${tokens["--osechi-color-text"]})`,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    lineHeight: tokens["--osechi-line-height-xs"],
    overflow: "visible",
    overflowWrap: { default: null, "[data-multiline]": "anywhere" },
    padding: tokens["--osechi-spacing-xs"],
    width: "max-content",
    whiteSpace: { default: "nowrap", "[data-multiline]": "normal" },
    "--layer-start-opacity": "initial",
    "--layer-start-transform": "initial",
    opacity: {
      default: "var(--layer-in-opacity, 1)",
      "[data-ending-style]": "var(--layer-out-opacity, 1)",
      "[data-starting-style]": "var(--layer-start-opacity, var(--layer-out-opacity, 1))",
    },
    pointerEvents: { default: "none", "[data-interactive]": "auto" },
    transform: {
      default: "var(--layer-in-transform, none)",
      "[data-ending-style]": "var(--layer-out-transform, none)",
      "[data-starting-style]":
        "var(--layer-start-transform, var(--tooltip-from-transform, var(--layer-out-transform, none)))",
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
    borderColor: `color-mix(in oklab, ${tokens["--osechi-color-border"]} 40%, transparent)`,
    borderStyle: "solid",
    borderWidth: "1px",
    boxSizing: "border-box",
    zIndex: 1,
  },
});

export type TooltipProps = ElementProps<
  "div",
  typeof styles,
  TooltipOwnProps &
    PlacedByTheTooltip & {
      /** The tooltip's background: a palette, a palette's shade or any CSS colour. Its text is then black or white, by how light the colour is. */
      color?: OsechiColor;
      /** `false` keeps the text white on every `color`; the theme's `autoContrast` unless given. */
      autoContrast?: boolean;
    }
>;

const defaults = defaultsOf<TooltipProps>(tooltipVariables)(tooltipDefaults);

const refusal =
  "Tooltip takes one element, or a component that renders one, as its child, or an element as its target. Text, a number, a fragment and several elements are not supported.";

const heardOnTheTarget = [
  "onClick",
  "onMouseEnter",
  "onMouseLeave",
  "onMouseMove",
  "onPointerDown",
  "onPointerEnter",
] as const;

const ownKeys = [
  "defaultOpened",
  "openDelay",
  "closeDelay",
  "interactive",
  "closeOnEscape",
  "closeOnClickOutside",
  "disabled",
  "position",
  "offset",
  "inline",
  "hideDetached",
  "withArrow",
  "arrowSize",
  "arrowOffset",
  "arrowRadius",
  "arrowPosition",
  "multiline",
  "zIndex",
  "keepMounted",
  "withinPortal",
  "color",
  "autoContrast",
  "label",
  "children",
  "target",
  "opened",
  "events",
  "onPositionChange",
  "middlewares",
  "portalProps",
  "transitionProps",
  "ref",
  "onClick",
  "onMouseEnter",
  "onMouseLeave",
] as const satisfies readonly (keyof TooltipProps)[];

export function Tooltip(rawProps: TooltipProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const base = createTooltipBase(props);
  const { root, part } = base.behaviour.bind(
    createParts(tooltipVariables, styles, props, {
      keep: ownKeys,
      color: { filled: { color: "--tooltip-bg", text: "--tooltip-color" } },
      variables: { "tooltip-radius": "radius" },
      mod: () => ({
        position: base.floating.position(),
        multiline: props.multiline,
        interactive: base.takesPointer(),
      }),
      keptStyle: () => ({
        ...wrappedWidth(props),
        ...base.panelStyle(),
      }),
      hiddenByStyle: base.floating.detached,
    }),
    {
      root: {
        slot: "content",
        own: { ref: base.floating.setDropdown },
        props: base.contentProps,
        bindsInThePage: {},
      },
    },
  );
  const arrow = part("arrow", () => ({ style: base.arrowStyle() }));

  const attach = (element: Element) => {
    const heard = Object.fromEntries(
      heardOnTheTarget.map((name) => [name, (event: Event) => heardBy(name, event)]),
    );
    attachProps(element, { ...heard, ref: [base.targetRef, props.ref] });
  };
  const heardBy = (name: (typeof heardOnTheTarget)[number], event: Event) => {
    const handler: unknown = props[name];
    if (typeof handler === "function") handler(event);
  };

  const isForATarget = createMemo(() => Boolean(props.target));
  const child = children(() => (isForATarget() ? undefined : props.children));
  const target = createMemo(() => {
    if (isForATarget()) {
      const element = base.givenTarget();
      if (element !== undefined) untrack(() => attach(element));
      return undefined;
    }
    const rendered = child();
    const element = soleOf(rendered, refusal);
    if (!isServer && element instanceof Element) untrack(() => attach(element));
    return rendered;
  });

  return (
    <>
      {target()}
      <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
        <Show when={base.mounted()}>
          <div {...root} id={base.panelId()} data-instant={undefined}>
            {props.label}
            <Show when={props.withArrow}>
              <div role="presentation" {...arrow} />
            </Show>
          </div>
        </Show>
      </OptionalPortal>
    </>
  );
}

Tooltip.Group = TooltipGroup;
Tooltip.Floating = TooltipFloating;
Tooltip.classes = {
  root: stableClass("Tooltip", "root"),
  arrow: stableClass("Tooltip", "arrow"),
};
Tooltip.extend = extend<TooltipProps>;
Tooltip.withProps = withProps(Tooltip);
