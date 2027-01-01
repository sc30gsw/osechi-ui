import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { onSettled } from "solid-js";
import { useSwipeActions, useSwipeRow } from "#/src/internal-swipe-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SwipeActionsContent: SwipeActionsContentProps;
  }
}

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    backgroundColor: tokens["--osechi-color-surface"],
    boxSizing: "border-box",
    minHeight: 0,
    position: "relative",
    transform: "translateX(var(--swipe-x, 0px))",
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: {
      default: "transform",
      "[data-swiping]": "none",
      [reducedMotion]: "none",
    },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    zIndex: 1,
  },
});

export type SwipeActionsContentProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What the row shows. Its links and buttons work as usual while the row is closed. A press on an open row only closes it. A drag across it pulls the row, so it selects no text. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<SwipeActionsContentProps>("SwipeActionsContent")({});

const takesDragsItself =
  '[draggable="true"], input, textarea, [contenteditable]:not([contenteditable=false])';

const staysNative = (event: Event) =>
  event.composedPath().some((node) => node instanceof Element && node.matches(takesDragsItself));

export function SwipeActionsContent(rawProps: SwipeActionsContentProps) {
  const props = withDefaults(defaults, rawProps);
  const list = useSwipeActions("SwipeActions.Content");
  const row = useSwipeRow("SwipeActions.Content");
  let element: HTMLDivElement | undefined;
  onSettled(() => {
    let onlyCloses = false;
    const controller = new AbortController();
    const options = { capture: true, signal: controller.signal };
    element?.addEventListener(
      "pointerdown",
      () => {
        onlyCloses = list.behaviour.api.onlyCloses(row.key());
      },
      options,
    );
    element?.addEventListener(
      "click",
      (event) => {
        if (!onlyCloses || event.detail === 0) return;
        onlyCloses = false;
        event.preventDefault();
        event.stopPropagation();
      },
      options,
    );
    for (const type of ["dragstart", "selectstart"]) {
      element?.addEventListener(
        type,
        (event) => {
          if (!staysNative(event) && list.behaviour.api.canMove(row.key())) event.preventDefault();
        },
        options,
      );
    }
    return () => controller.abort();
  });
  const { root } = list.behaviour.bind(
    createParts("SwipeActionsContent", styles, props, {
      keep: ["children"],
      carried: list.carried({ root: "content" }),
    }),
    {
      root: {
        slot: "content",
        props: () => ({ value: row.key() }),
        own: { ref: (given: HTMLDivElement) => (element = given) },
      },
    },
  );
  return <div {...root}>{props.children}</div>;
}

SwipeActionsContent.classes = { root: stableClass("SwipeActionsContent", "root") };
SwipeActionsContent.extend = extend<SwipeActionsContentProps>;
SwipeActionsContent.withProps = withProps(SwipeActionsContent);
