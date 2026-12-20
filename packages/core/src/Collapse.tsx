import * as stylex from "@stylexjs/stylex";
import { createEffect, onCleanup, Show, untrack } from "solid-js";
import { afterTransitions } from "#/src/after-transitions.ts";
import { createEnv } from "#/src/env.ts";
import { collapseVariables } from "#/src/Collapse.variables.ts";
import { collapsible, createBehaviour, createCollapsibleController } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  type ObjectStyled,
  withDefaults,
  withProps,
} from "#/src/parts.ts";

const styles = stylex.create({
  root: {
    "--collapse-transition-duration": "200ms",
    "--collapse-transition-timing-function": "ease",
    boxSizing: "border-box",
    height: {
      default: "var(--collapsible-panel-height)",
      '[data-orientation="horizontal"]': null,
      '[data-orientation="vertical"]:is([data-starting-style], [data-ending-style])': 0,
    },
    opacity: {
      default: 1,
      ":not([data-fixed-opacity]):is(:not([data-open]), [data-starting-style])": 0,
    },
    overflow: "clip",
    transitionDuration: {
      default: "var(--collapse-transition-duration)",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    transitionProperty: {
      default: "height, opacity",
      '[data-orientation="horizontal"]': "width, opacity",
      "[data-fixed-opacity]": "height",
      '[data-fixed-opacity][data-orientation="horizontal"]': "width",
    },
    transitionTimingFunction: "var(--collapse-transition-timing-function)",
    width: {
      default: null,
      '[data-orientation="horizontal"]': "var(--collapsible-panel-width)",
      '[data-orientation="horizontal"]:is([data-starting-style], [data-ending-style])': 0,
    },
  },
});

export type CollapseProps = ElementProps<
  "div",
  typeof styles,
  {
    /** Whether the content is shown: a change animates the height, or the width when horizontal, between zero and the content's size. */
    expanded: boolean;
    orientation?: "vertical" | "horizontal";
    /** Milliseconds; 200 unless given. Under `prefers-reduced-motion: reduce` the change is at once. */
    transitionDuration?: number;
    /** `ease` unless given. */
    transitionTimingFunction?: string;
    /** Fades the content in and out with its size. */
    animateOpacity?: boolean;
    /** Keeps the content in the document while it is collapsed; `false` removes it once the collapse ends. */
    keepMounted?: boolean;
    /** How kept content is hidden while collapsed: `activity` by the `hidden` attribute, `display-none` also by `display: none` in its style. */
    keepMountedMode?: KeepMountedMode;
    /** Called once each time `expanded` changes. */
    onTransitionStart?: () => void;
    /** Called once the change has finished, after its transition. A change interrupted by another reports no end. */
    onTransitionEnd?: () => void;
  } & ObjectStyled
>;

const defaults = defaultsOf<CollapseProps>(collapseVariables)({
  orientation: "vertical",
  animateOpacity: true,
  keepMounted: true,
  keepMountedMode: "activity",
});

function milliseconds(duration: number | undefined): string | undefined {
  return duration !== undefined && Number.isFinite(duration) && duration >= 0
    ? `${duration}ms`
    : undefined;
}

export function Collapse(rawProps: CollapseProps) {
  const props = withDefaults(defaults, rawProps);
  const controller = createCollapsibleController();
  let changingTo: boolean | undefined;
  let panel: HTMLElement | undefined;
  onCleanup(() => (changingTo = undefined));
  const behaviour = createBehaviour(collapsible, () => ({
    defaultOpen: untrack(() => props.expanded) === true,
    controller,
    onOpenChangeComplete: (open: boolean) => {
      if (open !== changingTo) return;
      afterTransitions(panel, () => {
        if (open !== changingTo) return;
        changingTo = undefined;
        untrack(() => props.onTransitionEnd)?.();
      });
    },
  }));
  createEffect(
    () => props.expanded,
    (expanded) => {
      changingTo = expanded;
      untrack(() => props.onTransitionStart)?.();
      controller.setOpen(expanded);
    },
    { defer: true },
  );
  const shown = () => behaviour.present("panel", () => ({ keepMounted: false }));
  const present = () => props.expanded || shown();
  const env = createEnv();
  const { root } = behaviour.bind(
    createParts(collapseVariables, styles, props, {
      variables: {
        "collapse-transition-duration": (given) =>
          env() === "test" ? "0ms" : milliseconds(given.transitionDuration),
        "collapse-transition-timing-function": "transitionTimingFunction",
      },
      keep: [
        "expanded",
        "orientation",
        "transitionDuration",
        "animateOpacity",
        "keepMounted",
        "keepMountedMode",
        "onTransitionStart",
        "onTransitionEnd",
        "style",
        "children",
      ],
      mod: () => ({
        orientation: props.orientation,
        "fixed-opacity": props.animateOpacity === false,
      }),
      sdkWritesStyle: true,
      hiddenByStyle: () =>
        props.keepMounted && props.keepMountedMode === "display-none" && !present(),
    }),
    {
      root: {
        slot: "panel",
        own: { ref: (element: HTMLElement) => (panel = element) },
        props: () => ({ keepMounted: true }),
      },
    },
  );
  return (
    <div {...root}>
      <Show when={props.keepMounted || present()}>{props.children}</Show>
    </div>
  );
}

Collapse.extend = extend<CollapseProps>;
Collapse.withProps = withProps(Collapse);
