import type { JSX } from "@solidjs/web";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  stableClass,
  type SwipeSide,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createUniqueId } from "solid-js";
import { SwipeSideContext, useSwipeActions, useSwipeRow } from "#/src/internal-swipe-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SwipeActionsActions: SwipeActionsActionsProps;
  }
}

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    "--swipe-actions-armed": { default: "0", "[data-full]": "1" },
    display: "flex",
    insetBlock: 0,
    insetInlineEnd: { default: null, '[data-side="end"]': 0 },
    insetInlineStart: { default: null, '[data-side="start"]': 0 },
    position: "absolute",
    transitionDelay: { default: tokens["--osechi-duration-normal"], "[data-shown]": "0s" },
    transitionDuration: "0s",
    transitionProperty: { default: "visibility", [reducedMotion]: "none" },
    visibility: { default: "hidden", "[data-shown]": "visible" },
    zIndex: 0,
  },
});

export type SwipeActionsActionsProps = ElementProps<
  "div",
  typeof styles,
  {
    /** `SwipeActions.Action` components. The main one is at the edge of the row: the first at the start, the last at the end. */
    children?: JSX.Element;
    /** The side of the row the actions sit on. Those at the `end` show when the row is pulled toward its start, to the left in English. */
    side: SwipeSide;
  }
>;

const defaults = defaultsOf<SwipeActionsActionsProps>("SwipeActionsActions")({});

export function SwipeActionsActions(rawProps: SwipeActionsActionsProps) {
  const props = withDefaults(defaults, rawProps);
  const list = useSwipeActions("SwipeActions.Actions");
  const row = useSwipeRow("SwipeActions.Actions");
  const side = () => props.side;
  const id = createUniqueId();
  const { root } = list.behaviour.bind(
    createParts("SwipeActionsActions", styles, props, {
      keep: ["children", "side"],
      carried: list.carried({ root: "actions" }),
    }),
    {
      root: {
        slot: "actions",
        props: () => ({ value: `${id}:${side()}:${row.key()}`, row: row.key(), side: side() }),
      },
    },
  );
  return (
    <div {...root}>
      <SwipeSideContext value={{ side }}>{props.children}</SwipeSideContext>
    </div>
  );
}

SwipeActionsActions.classes = { root: stableClass("SwipeActionsActions", "root") };
SwipeActionsActions.extend = extend<SwipeActionsActionsProps>;
SwipeActionsActions.withProps = withProps(SwipeActionsActions);
