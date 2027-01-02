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
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { createEffect, createUniqueId, onSettled, untrack } from "solid-js";
import {
  inDocumentOrder,
  type JoinedAction,
  SwipeRowContext,
  useSwipeActions,
} from "#/src/internal-swipe-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SwipeActionsRow: SwipeActionsRowProps;
  }
}

const reducedMotion = "@media (prefers-reduced-motion: reduce)";

const styles = stylex.create({
  root: {
    boxSizing: "border-box",
    display: "grid",
    gridTemplateColumns: "minmax(0, 1fr)",
    gridTemplateRows: { default: "minmax(0, 1fr)", "[data-leaving]": "minmax(0, 0fr)" },
    minHeight: { default: "2.75rem", "[data-leaving]": 0 },
    overflow: "clip",
    pointerEvents: { default: null, "[data-leaving]": "none" },
    position: "relative",
    touchAction: "pan-y",
    transitionDelay: { default: "0s", "[data-leaving]": tokens["--osechi-duration-normal"] },
    transitionDuration: tokens["--osechi-duration-normal"],
    transitionProperty: { default: "grid-template-rows, min-height", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    "::before": {
      borderRadius: "inherit",
      content: '""',
      inset: 0,
      outlineColor: focusRing.color,
      outlineOffset: focusRing.inside,
      outlineStyle: { default: "none", ":focus-visible": "solid" },
      outlineWidth: focusRing.width,
      pointerEvents: "none",
      position: "absolute",
      zIndex: 2,
    },
  },
});

export type SwipeActionsRowProps = ElementProps<
  "li",
  typeof styles,
  {
    /** One `SwipeActions.Content`, and a `SwipeActions.Actions` for each side that has actions. Put those of the start before the content and those of the end after it. */
    children?: JSX.Element;
    /** Names the row in `opened`. Keep the name while the row shows the same data, as with the id of a message. A position in the list is no good name. */
    value: string;
    /** Runs the main action of a side, the one at the edge of the row, after a pull past 60% of the row. The row leaves and the list closes the gap first. Take the row out of your data here: a row that is still there comes back. Without it a long pull only opens the row. */
    onFullSwipe?: (side: SwipeSide) => void;
    /** Keeps the row closed and out of the Tab order. */
    disabled?: boolean;
  }
>;

const defaults = defaultsOf<SwipeActionsRowProps>("SwipeActionsRow")({});

export function SwipeActionsRow(rawProps: SwipeActionsRowProps) {
  const props = withDefaults(defaults, rawProps);
  const list = useSwipeActions("SwipeActions.Row");
  const descriptionId = createUniqueId();
  const actions = new Set<JoinedAction>();
  let element: HTMLLIElement | undefined;
  const key = () => props.value;
  const joinAction = (action: JoinedAction) => {
    actions.add(action);
    return () => void actions.delete(action);
  };
  let joinedAs = untrack(key);
  onSettled(() =>
    list.join({
      key: () => joinedAs,
      element: () => element,
      isOff: () => props.disabled === true,
      takesFullSwipe: () => props.onFullSwipe !== undefined,
      runFullSwipe: (side) => props.onFullSwipe?.(side),
      actionsOn: (side) => inDocumentOrder(actions).filter((action) => action.side() === side),
    }),
  );
  createEffect(
    () => ({ isOff: props.disabled, value: props.value }),
    ({ value }) => {
      joinedAs = value;
      list.settle();
    },
    { defer: true },
  );
  const { root } = list.behaviour.bind(
    createParts("SwipeActionsRow", styles, props, {
      keep: ["children", "value", "onFullSwipe", "disabled"],
      mod: () => ({ disabled: props.disabled }),
      own: {
        get tabindex() {
          return props.disabled ? undefined : 0;
        },
        get "aria-describedby"() {
          return props.disabled ? undefined : descriptionId;
        },
      },
      carried: list.carried({ root: "row" }),
    }),
    {
      root: {
        slot: "row",
        props: () => ({ value: props.value }),
        own: { ref: (given: HTMLLIElement) => (element = given) },
      },
    },
  );
  return (
    <li {...root}>
      <SwipeRowContext value={{ key, joinAction }}>{props.children}</SwipeRowContext>
      <span id={descriptionId} hidden>
        {list.description()}
      </span>
    </li>
  );
}

SwipeActionsRow.classes = { root: stableClass("SwipeActionsRow", "root") };
SwipeActionsRow.extend = extend<SwipeActionsRowProps>;
SwipeActionsRow.withProps = withProps(SwipeActionsRow);
