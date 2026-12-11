import * as stylex from "@stylexjs/stylex";
import { createEffect, Show, untrack } from "solid-js";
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
    boxSizing: "border-box",
    height: {
      default: "var(--collapsible-panel-height)",
      '[data-orientation="horizontal"]': null,
    },
    overflow: "clip",
    width: {
      default: null,
      '[data-orientation="horizontal"]': "var(--collapsible-panel-width)",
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
    /** Called once the change has finished, after its transition. */
    onTransitionEnd?: () => void;
  }
>;

const defaults = defaultsOf<CollapseProps>("Collapse")({
  orientation: "vertical",
  animateOpacity: true,
  keepMounted: true,
  keepMountedMode: "activity",
});

export function Collapse(rawProps: CollapseProps) {
  const props = withDefaults(defaults, rawProps);
  const controller = createCollapsibleController();
  let changingTo: boolean | undefined;
  const behaviour = createBehaviour(collapsible, () => ({
    defaultOpen: untrack(() => props.expanded) === true,
    controller,
    onOpenChangeComplete: (open: boolean) => {
      if (open !== changingTo) return;
      changingTo = undefined;
      untrack(() => props.onTransitionEnd)?.();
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
  const { root } = behaviour.bind(
    createParts("Collapse", styles, props, {
      keep: [
        "expanded",
        "orientation",
        "transitionDuration",
        "transitionTimingFunction",
        "animateOpacity",
        "keepMounted",
        "keepMountedMode",
        "onTransitionStart",
        "onTransitionEnd",
        "children",
      ],
      mod: () => ({
        orientation: props.orientation,
      }),
      sdkWritesStyle: true,
      hiddenByStyle: () =>
        props.keepMounted !== false && props.keepMountedMode === "display-none" && !shown(),
    }),
    { root: { slot: "panel", props: () => ({ keepMounted: true }) } },
  );
  return (
    <div {...root}>
      <Show when={props.keepMounted !== false || shown()}>{props.children}</Show>
    </div>
  );
}

Collapse.extend = extend<CollapseProps>;
Collapse.withProps = withProps(Collapse);
