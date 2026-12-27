import * as stylex from "@stylexjs/stylex";
import { tokens } from "#/src/tokens.stylex.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { isServer, type JSX } from "@solidjs/web";
import { hearEscape } from "#/src/hear-escape.ts";
import {
  children,
  createEffect,
  createMemo,
  createSignal,
  latest,
  onCleanup,
  untrack,
} from "solid-js";
import type { OsechiColor } from "#/src/colors.ts";
import { createDirection } from "#/src/direction.tsx";
import { placementOf } from "#/src/floating-placement.ts";
import type { FloatingPosition } from "#/src/floating-position.ts";
import { OptionalPortal } from "#/src/optional-portal.tsx";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import type { PortalProps } from "#/src/portal.tsx";
import { attachProps, asPanel, soleOf } from "#/src/sole-element.ts";
import { stableClass } from "#/src/stable-class.ts";
import type { VariableProp } from "#/src/style-props.ts";
import { type PlacedByTheTooltip, wrappedWidth } from "#/src/tooltip-look.ts";
import {
  restingTooltip,
  type TooltipAsk,
  tooltipAfter,
  tooltipEvents,
  type TooltipState,
} from "#/src/tooltip-states.ts";
import { tooltipFloatingVariables } from "#/src/TooltipFloating.variables.ts";

const styles = stylex.create({
  root: {
    "--tooltip-bg": tokens["--osechi-color-overlay"],
    "--tooltip-color": tokens["--osechi-color-text"],
    "--tooltip-radius": "initial",
    backgroundColor: "var(--tooltip-bg)",
    borderRadius: `var(--tooltip-radius, var(${defaultRadius.property}, min(2rem, ${tokens["--osechi-radius-xl"]})))`,
    boxShadow: tokens["--osechi-shadow-md"],
    boxSizing: "border-box",
    color: "var(--tooltip-color)",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xs"],
    lineHeight: tokens["--osechi-line-height-xs"],
    overflow: "visible",
    overflowWrap: { default: null, "[data-multiline]": "anywhere" },
    padding: tokens["--osechi-spacing-xs"],
    width: "max-content",
    whiteSpace: { default: "nowrap", "[data-multiline]": "normal" },
    borderStyle: "none",
    pointerEvents: "none",
  },
});

export type TooltipFloatingProps = ElementProps<
  "div",
  typeof styles,
  PlacedByTheTooltip & {
    /** What the tooltip says. It follows the pointer, so a keyboard and a screen reader never meet it, and a touch only in passing: say anything that matters in the page too, or use `Tooltip`. */
    label: JSX.Element;
    /** The one element the tooltip is for, or a component that renders one. */
    children: JSX.Element;
    /** Whether the tooltip starts shown. It has no place beside the pointer until the pointer moves on the target. */
    defaultOpened?: boolean;
    /** The side of the pointer the tooltip is on, `right` unless given, and the end it lines up with. `left` and `right` stay the same in a right-to-left `DirectionProvider`. The tooltip slides back when it would run off the page. */
    position?: FloatingPosition;
    /** The pixels between the pointer and the tooltip, 10 unless given. */
    offset?: number;
    /** Shows no tooltip. */
    disabled?: boolean;
    /** Off unless `true`: the text wraps, in a tooltip no wider than 20rem or the page unless `w` or `maw` is given. Without it the tooltip is one line, however long. */
    multiline?: boolean;
    /** The tooltip's background: a palette, a palette's shade or any CSS colour. The text on it meets its contrast: a palette's own text, or black or white for a shade or any other colour. */
    color?: OsechiColor;
    /** The theme's `autoContrast` unless given. `false` makes the text on every `color` the theme's white. */
    autoContrast?: boolean;
    /** The tooltip's corners, `--tooltip-radius`: a key of the `radius` scale, a number of pixels or any CSS length; unless given, the theme's default radius, or with none the `xl` radius up to 2rem. */
    radius?: VariableProp<typeof tooltipFloatingVariables, "tooltip-radius">;
    /** The tooltip's `z-index`, 300 unless given. The shown tooltip is in the top layer, over the page whatever its `z-index`. */
    zIndex?: string | number;
    /** On unless `false`: the tooltip renders in a `Portal`, out of the element it is written in. The server writes nothing of a tooltip in a portal. */
    withinPortal?: boolean;
    /** The props of that `Portal`. */
    portalProps?: Omit<PortalProps, "children">;
  }
>;

const defaults = defaultsOf<TooltipFloatingProps>(tooltipFloatingVariables)({
  defaultOpened: false,
  position: "right",
  offset: 10,
  disabled: false,
  multiline: false,
  zIndex: 300,
  withinPortal: true,
});

const refusal =
  "Tooltip.Floating takes one element, or a component that renders one. Text, a number, a fragment and several elements are not supported.";

type Point = { readonly x: number; readonly y: number };

const fromTheEdge = 5;

const followsThePointer = {
  controlled: false,
  disabled: false,
  ...tooltipEvents({ focus: false }),
  openDelays: false,
  closeDelays: false,
  closeOnEscape: true,
  closeOnClickOutside: false,
} as const;

export function TooltipFloating(rawProps: TooltipFloatingProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  const direction = createDirection().dir;
  let now: TooltipState = { ...restingTooltip, opened: untrack(() => props.defaultOpened) };
  const label = children(() => props.label);
  const [opened, setOpened] = createSignal(now.opened, { ownedWrite: true });
  const [pointer, setPointer] = createSignal<Point | undefined>(undefined);
  const [isPlaced, setIsPlaced] = createSignal(false);
  const [panel, setPanel] = createSignal<HTMLElement | undefined>(undefined, { ownedWrite: true });
  const wanted = () => opened() && !props.disabled;
  const shown = () => latest(wanted) && wanted();

  const ask = (what: TooltipAsk) => {
    now = tooltipAfter(what, now, followsThePointer);
    setOpened(now.opened);
  };
  const follow = ({ clientX, clientY }: MouseEvent) => {
    if (Number.isFinite(clientX) && Number.isFinite(clientY)) {
      setPointer({ x: clientX, y: clientY });
      setIsPlaced(true);
    }
  };

  createEffect(
    () => (shown() ? panel() : undefined),
    (element) => {
      if (element === undefined) return;
      element.showPopover();
      const stopHearing = hearEscape(() => ask("escape"));
      return () => {
        stopHearing();
        if (element.isConnected) element.hidePopover();
      };
    },
  );

  createEffect(
    () => ({
      element: shown() ? panel() : undefined,
      at: pointer(),
      position: props.position,
      offset: props.offset,
      rightToLeft: direction() === "rtl",
      says: [label(), props.multiline],
    }),
    ({ element, at, position, offset, rightToLeft }) => {
      if (element === undefined || at === undefined) return;
      const { offsetWidth: width, offsetHeight: height } = element;
      const { clientWidth, clientHeight } = document.documentElement;
      const { x, y } = placementOf({
        anchor: { ...at, width: 0, height: 0 },
        size: { width, height },
        inner: { width, height },
        viewport: { x: 0, y: 0, width: clientWidth, height: clientHeight },
        position,
        offset: { mainAxis: offset, crossAxis: 0 },
        shift: {
          padding: {
            top: fromTheEdge,
            right: fromTheEdge,
            bottom: fromTheEdge,
            left: fromTheEdge,
          },
          along: () => true,
          over: true,
        },
        rightToLeft,
      });
      element.style.left = `${Math.round(x)}px`;
      element.style.top = `${Math.round(y)}px`;
    },
  );

  const { root } = createParts(tooltipFloatingVariables, styles, props, {
    keep: [
      "label",
      "children",
      "defaultOpened",
      "position",
      "offset",
      "disabled",
      "multiline",
      "zIndex",
      "withinPortal",
      "portalProps",
      "color",
      "autoContrast",
      "ref",
    ],
    color: { filled: { color: "--tooltip-bg", text: "--tooltip-color" } },
    variables: { "tooltip-radius": "radius" },
    mod: () => ({ multiline: props.multiline }),
    keptStyle: () => ({
      position: "fixed",
      ...(isPlaced() ? {} : { left: "auto", "inset-inline-start": "0" }),
      right: "auto",
      bottom: "auto",
      margin: "0",
      ...wrappedWidth(props),
      "z-index": props.zIndex,
    }),
  });

  const child = children(() => props.children);
  const target = createMemo(() => {
    const rendered = child();
    const element = soleOf(rendered, refusal);
    if (!isServer && element instanceof Element) {
      onCleanup(() => ask("target-goes"));
      untrack(() =>
        attachProps(element, {
          ref: [props.ref],
          onMouseEnter: (event: MouseEvent) => {
            follow(event);
            ask("pointer-enters");
          },
          onMouseMove: follow,
          onMouseLeave: () => ask("pointer-leaves"),
        }),
      );
    }
    return rendered;
  });

  return (
    <>
      {target()}
      <OptionalPortal {...props.portalProps} withinPortal={props.withinPortal}>
        {asPanel(
          <div {...root} popover="manual" ref={setPanel}>
            {label()}
          </div>,
        )}
      </OptionalPortal>
    </>
  );
}

TooltipFloating.classes = { root: stableClass("TooltipFloating", "root") };
TooltipFloating.extend = extend<TooltipFloatingProps>;
TooltipFloating.withProps = withProps(TooltipFloating);
