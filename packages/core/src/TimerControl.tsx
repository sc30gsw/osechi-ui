import * as stylex from "@stylexjs/stylex";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { TimerController } from "#/src/create-timer.ts";
import { defaultRadius } from "#/src/default-radius.stylex.ts";
import { focusRing } from "#/src/focus-ring.stylex.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { targetSize } from "#/src/target-size.stylex.ts";
import { useTimer } from "#/src/timer-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    appearance: "none",
    backgroundColor: "transparent",
    borderRadius: `var(${defaultRadius.property}, ${tokens["--osechi-radius-sm"]})`,
    borderStyle: "none",
    borderWidth: 0,
    boxSizing: "border-box",
    color: "inherit",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    display: "inline-flex",
    font: "inherit",
    justifyContent: "center",
    lineHeight: 1,
    margin: 0,
    minHeight: targetSize.minimum,
    minWidth: targetSize.minimum,
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
    },
    outlineColor: focusRing.color,
    outlineOffset: focusRing.outside,
    outlineStyle: {
      default: "none",
      ":focus-visible": "solid",
    },
    outlineWidth: focusRing.width,
    padding: 0,
    touchAction: "manipulation",
  },
});

export type TimerControlProps = ElementProps<
  "button",
  typeof styles,
  {
    /** What a click does to the timer. `onClick` is called after it. */
    action: Extract<keyof TimerController, "start" | "pause" | "resume" | "reset" | "restart">;
    type?: never;
  }
>;

const defaults = defaultsOf<TimerControlProps>("TimerControl")({});

export function TimerControl(rawProps: TimerControlProps) {
  const props = withDefaults(defaults, rawProps);
  const timer = useTimer("Timer.Control");
  const { root } = createParts("TimerControl", styles, props, {
    keep: ["action", "type"],
    mod: () => ({ action: props.action }),
    carried: timer.carried({ root: "control" }),
  });
  return (
    <button
      {...root}
      {...buttonAttributes({ component: "button" }, undefined)}
      onClick={(event) => {
        timer.controller()[props.action]();
        callHandler(props.onClick, event);
      }}
    />
  );
}

TimerControl.classes = { root: stableClass("TimerControl", "root") };
TimerControl.extend = extend<TimerControlProps>;
TimerControl.withProps = withProps(TimerControl);
