import * as stylex from "@stylexjs/stylex";
import { pressedByAgent } from "#/src/pressed-by-agent.ts";
import { bareButtonLook } from "#/src/bare-button-look.ts";
import { buttonAttributes } from "#/src/button-behaviour.ts";
import { callHandler } from "#/src/call-handler.ts";
import type { TimerController } from "#/src/create-timer.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { withSharedLook } from "#/src/shared-look.ts";
import { stableClass } from "#/src/stable-class.ts";
import { statuses } from "#/src/statuses.stylex.ts";
import { useTimer } from "#/src/timer-context.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const own = stylex.create({
  root: {
    WebkitTapHighlightColor: "transparent",
    cursor: {
      default: tokens["--osechi-cursor-type"],
      ":disabled": "not-allowed",
    },
    opacity: {
      default: null,
      ":disabled": statuses.disabledOpacity,
    },
  },
});

const styles = withSharedLook(bareButtonLook, own);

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
  const pressed = pressedByAgent(root);
  return (
    <button
      {...root}
      {...pressed}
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
