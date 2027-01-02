import type { JSX } from "@solidjs/web";
import { type OsechiColor, UnstyledButton } from "@osechi/core";
import {
  callHandler,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  rendersSomething,
  stableClass,
  withDefaults,
  withProps,
} from "@osechi/core/authoring";
import { focusRing } from "@osechi/core/authoring/focus-ring.stylex";
import { statuses } from "@osechi/core/authoring/statuses.stylex";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import { children, onSettled, Show } from "solid-js";
import { useSwipeActions, useSwipeRow, useSwipeSide } from "#/src/internal-swipe-context.ts";

declare module "@osechi/core" {
  interface OsechiThemedComponents {
    SwipeActionsAction: SwipeActionsActionProps;
  }
}

const reducedMotion = "@media (prefers-reduced-motion: reduce)";
const forcedColors = "@media (forced-colors: active)";
const atTheStart = '[data-side="start"]';
const atTheEnd = '[data-side="end"]';
const main = `:is(${atTheStart}:first-child, ${atTheEnd}:last-child)`;
const nearest = `:is(${atTheStart}:last-child, ${atTheEnd}:first-child)`;
const armed = "var(--swipe-actions-armed, 0)";
const pastTheRow = "100vw";

const styles = stylex.create({
  root: {
    "--swipe-action-color": "var(--osechic-shade-filled)",
    "--swipe-action-strength": { default: "1", ":disabled": statuses.disabledOpacity },
    "--swipe-action-text": "var(--osechic-shade-contrast)",
    alignItems: "center",
    backgroundColor: "var(--swipe-action-color)",
    color: "var(--swipe-action-text)",
    display: "flex",
    flexShrink: 0,
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-sm"],
    fontWeight: tokens["--osechi-font-weight-medium"],
    justifyContent: "center",
    lineHeight: tokens["--osechi-line-height-sm"],
    minHeight: "2.75rem",
    minWidth: "4.5rem",
    outlineColor: "var(--swipe-action-text)",
    outlineOffset: focusRing.inside,
    paddingInline: tokens["--osechi-spacing-md"],
    position: "relative",
    textAlign: "center",
    userSelect: "none",
    zIndex: { default: 0, [main]: 1 },
    "::before": {
      backgroundColor: { default: "var(--swipe-action-color)", [forcedColors]: "ButtonFace" },
      content: { default: null, [nearest]: '""' },
      insetBlock: 0,
      insetInlineEnd: { default: null, [atTheEnd]: "100%" },
      insetInlineStart: { default: null, [atTheStart]: "100%" },
      position: "absolute",
      width: pastTheRow,
    },
    "::after": {
      backgroundColor: { default: "var(--swipe-action-color)", [forcedColors]: "ButtonFace" },
      content: { default: null, [main]: '""' },
      insetBlock: 0,
      insetInlineEnd: { default: null, [atTheEnd]: 0 },
      insetInlineStart: { default: null, [atTheStart]: 0 },
      position: "absolute",
      transitionDuration: tokens["--osechi-duration-normal"],
      transitionProperty: { default: "width", [reducedMotion]: "none" },
      transitionTimingFunction: tokens["--osechi-ease-out"],
      width: `calc(${armed} * ${pastTheRow})`,
      zIndex: -1,
    },
  },
  inner: {
    alignItems: "center",
    display: "flex",
    gap: tokens["--osechi-spacing-xs"],
    opacity: { default: "var(--swipe-action-strength)", ":active": 0.6 },
    transform: `scale(calc(1 + 0.15 * ${armed}))`,
    transitionDuration: tokens["--osechi-duration-fast"],
    transitionProperty: { default: "opacity, transform", [reducedMotion]: "none" },
    transitionTimingFunction: tokens["--osechi-ease-out"],
    whiteSpace: "nowrap",
  },
  section: { alignItems: "center", display: "flex", flexShrink: 0 },
  label: { alignItems: "center", display: "flex" },
});

export type SwipeActionsActionProps = ElementProps<
  "button",
  typeof styles,
  {
    /** The label. Give `aria-label` too when the button shows an icon alone. */
    children?: JSX.Element;
    /** What stands before the label, such as an icon. */
    leftSection?: JSX.Element;
    /** A palette, a palette's shade or any CSS colour. The primary palette unless given. */
    color?: OsechiColor;
    /** Makes the row leave after a press, and runs once the list has closed the gap. Take the row out of your data here: a row that is still there comes back. It does not run when this action, the row or the list is gone before that. An `onClick` that calls `preventDefault` keeps the row. */
    onRowLeaveEnd?: () => void;
    type?: never;
  }
>;

const defaults = defaultsOf<SwipeActionsActionProps>("SwipeActionsAction")({});

export function SwipeActionsAction(rawProps: SwipeActionsActionProps) {
  const props = withDefaults(defaults, rawProps);
  const list = useSwipeActions("SwipeActions.Action");
  const row = useSwipeRow("SwipeActions.Action");
  const { side } = useSwipeSide("SwipeActions.Action");
  const left = children(() => props.leftSection);
  const label = children(() => props.children);
  let inner: HTMLSpanElement | undefined;
  const { root, part } = createParts("SwipeActionsAction", styles, props, {
    keep: ["children", "leftSection", "color", "onRowLeaveEnd", "type"],
    color: {
      filled: { color: "--swipe-action-color", text: "--swipe-action-text" },
      orPrimary: true,
    },
    mod: () => ({ side: side() }),
    carried: list.carried({ root: "action" }),
    wraps: [],
  });
  const action = { side, element: () => inner, leaveEnd: () => props.onRowLeaveEnd };
  onSettled(() => row.joinAction(action));
  return (
    <UnstyledButton
      {...root}
      onClick={(event) => {
        callHandler(props.onClick, event);
        if (event.defaultPrevented) return;
        if (props.onRowLeaveEnd === undefined) list.close();
        else list.leave(row.key(), action, event.currentTarget.matches(main));
      }}
    >
      <span {...part("inner")} ref={(element) => (inner = element)}>
        <Show when={rendersSomething(left())}>
          <span {...part("section")} data-position="left">
            {left()}
          </span>
        </Show>
        <Show when={rendersSomething(label())}>
          <span {...part("label")}>{label()}</span>
        </Show>
      </span>
    </UnstyledButton>
  );
}

SwipeActionsAction.classes = {
  root: stableClass("SwipeActionsAction", "root"),
  inner: stableClass("SwipeActionsAction", "inner"),
  section: stableClass("SwipeActionsAction", "section"),
  label: stableClass("SwipeActionsAction", "label"),
};
SwipeActionsAction.extend = extend<SwipeActionsActionProps>;
SwipeActionsAction.withProps = withProps(SwipeActionsAction);
