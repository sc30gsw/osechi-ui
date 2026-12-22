import * as stylex from "@stylexjs/stylex";
import { createEffect, createSignal, onCleanup, Show, untrack } from "solid-js";
import { afterTransitions } from "#/src/after-transitions.ts";
import {
  atRest,
  type CollapseMotion,
  holdsContent,
  isSettledBy,
  motionAfter,
  reportsEnd,
} from "#/src/collapse-states.ts";
import { createEnv } from "#/src/env.ts";
import { collapseVariables } from "#/src/Collapse.variables.ts";
import { collapsible, createBehaviour, createCollapsibleController } from "#/src/headless.ts";
import type { KeepMountedMode } from "#/src/keep-mounted.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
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
    overflow: { default: null, "[data-moving]": "clip" },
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
  }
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
  let panel: HTMLElement | undefined;
  let removed = false;
  onCleanup(() => (removed = true));
  const [motion, setMotion] = createSignal<CollapseMotion>((last) =>
    motionAfter(last, props.expanded),
  );
  const behaviour = createBehaviour(collapsible, () => ({
    defaultOpen: untrack(() => props.expanded) === true,
    controller,
    onOpenChangeComplete: (open: boolean) => {
      const change = untrack(motion);
      if (!isSettledBy(change, open)) return;
      afterTransitions(panel, () => {
        if (!reportsEnd(untrack(motion), change, removed)) return;
        setMotion(atRest(change));
        untrack(() => props.onTransitionEnd)?.();
      });
    },
  }));
  createEffect(
    motion,
    ({ expanded, moving }) => {
      if (!moving) return;
      untrack(() => props.onTransitionStart)?.();
      controller.setOpen(expanded);
    },
    { defer: true },
  );
  const shown = () => behaviour.present("panel", () => ({ keepMounted: false }));
  const holds = (kept: boolean) => holdsContent(kept, props.expanded, shown());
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
        "children",
      ],
      mod: () => ({
        orientation: props.orientation,
        "fixed-opacity": props.animateOpacity === false,
        moving: motion().moving,
      }),
      hiddenByStyle: () =>
        props.keepMounted && props.keepMountedMode === "display-none" && !holds(false),
      hiddenByAttribute: () => !holds(false),
    }),
    {
      root: {
        slot: "panel",
        measures: ["--collapsible-panel-height", "--collapsible-panel-width"],
        block: () => motion().moving && motion().expanded,
        own: { ref: (element: HTMLElement) => (panel = element) },
        props: () => ({ keepMounted: true }),
      },
    },
  );
  return (
    <div {...root}>
      <Show when={holds(props.keepMounted)}>{props.children}</Show>
    </div>
  );
}

Collapse.extend = extend<CollapseProps>;
Collapse.withProps = withProps(Collapse);
