import { children, createEffect, Show } from "solid-js";
import type { JSX } from "@solidjs/web";
import * as stylex from "@stylexjs/stylex";
import { createTimer, type TimerController } from "#/src/create-timer.ts";
import { rendersSomething } from "#/src/renders-something.ts";
import {
  carrierOf,
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTheme } from "#/src/theme-context.ts";
import { TimerContext, type TimerPart } from "#/src/timer-context.ts";
import { formatTimerValue, parseDuration, type TimerValue } from "#/src/timer-value.ts";
import { TimerControl } from "#/src/TimerControl.tsx";
import { TimerSegment } from "#/src/TimerSegment.tsx";
import { TimerSeparator } from "#/src/TimerSeparator.tsx";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    alignItems: "center",
    display: "inline-flex",
    fontFamily: tokens["--osechi-font-family"],
    fontSize: tokens["--osechi-font-size-xl"],
    fontVariantNumeric: "tabular-nums",
    gap: tokens["--osechi-spacing-sm"],
  },
  value: {
    fontWeight: tokens["--osechi-font-weight-bold"],
    lineHeight: 1,
  },
});

export type TimerProps = ElementProps<
  "div",
  typeof styles,
  {
    /** What `createTimer` returns. With it the timer shows and drives that one, and `startMs` to `onComplete` are not read. */
    controller?: TimerController | null;
    /** The milliseconds a stopwatch counts from, or a countdown has. 0 unless given. A change stops the timer and puts it back to the new value. */
    startMs?: number;
    /** The milliseconds at which the timer stops and calls `onComplete`. Unless given, a stopwatch runs on and a countdown ends at 0. */
    targetMs?: number;
    /** Counts down in place of up. A change stops the timer and puts it back to `startMs`. */
    countdown?: boolean;
    /** The milliseconds between two ticks. */
    interval?: number;
    /** Starts the timer once the page shows it. It is read once. */
    autoStart?: boolean;
    /** Called on each tick, with the time the timer now shows. */
    onTick?: (value: TimerValue) => void;
    /** Called when the timer reaches `targetMs`, once for each run. */
    onComplete?: () => void;
    /** How the time is written when there are no `children`: `DD`, `HH`, `mm` and `ss` for two digits, `D`, `H`, `m` and `s` for as many as it needs, `SSS` for milliseconds, `SS` for hundredths of a second and `S` for milliseconds with no leading zero. These letters are replaced inside a word too. */
    format?: string;
    /** A layout of your own, made of `Timer.Segment`, `Timer.Separator` and `Timer.Control`, in place of the time that `format` writes. */
    children?: JSX.Element;
  },
  TimerPart
>;

const defaults = defaultsOf<TimerProps>("Timer")({
  countdown: false,
  interval: 1000,
  autoStart: false,
  format: "HH:mm:ss",
});

function TimerLayout(props: { children: JSX.Element; readout: JSX.Element }) {
  const layout = children(() => props.children);
  return (
    <Show when={rendersSomething(layout())} fallback={props.readout}>
      {layout()}
    </Show>
  );
}

export function Timer(rawProps: TimerProps) {
  const props = withDefaults(defaults, rawProps);
  const theme = useTheme();
  const own = createTimer({
    startMs: () => (props.controller ? undefined : props.startMs),
    targetMs: () => (props.controller ? undefined : props.targetMs),
    countdown: () => (props.controller ? undefined : props.countdown),
    interval: () => (props.controller ? undefined : props.interval),
    autoStart: () => (props.controller ? undefined : props.autoStart),
    get onTick() {
      return props.controller ? undefined : props.onTick;
    },
    get onComplete() {
      return props.controller ? undefined : props.onComplete;
    },
  });
  createEffect(
    () => Boolean(props.controller),
    (replaced) => {
      if (replaced) own.reset();
    },
  );
  const controller = () => props.controller ?? own;
  const { root, part } = createParts("Timer", styles, props, {
    keep: [
      "autoStart",
      "children",
      "controller",
      "countdown",
      "format",
      "interval",
      "onComplete",
      "onTick",
      "startMs",
      "targetMs",
    ],
    own: { role: "timer", "aria-live": "off" },
  });
  return (
    <div {...root}>
      <TimerContext
        value={{ controller, carried: carrierOf("Timer", props, theme, { passesUnstyled: true }) }}
      >
        <TimerLayout
          readout={
            <span {...part("value")}>
              {formatTimerValue(controller().value().totalMs, props.format)}
            </span>
          }
        >
          {props.children}
        </TimerLayout>
      </TimerContext>
    </div>
  );
}

Timer.Segment = TimerSegment;
Timer.Separator = TimerSeparator;
Timer.Control = TimerControl;
Timer.parse = parseDuration;
Timer.classes = {
  root: stableClass("Timer", "root"),
  value: stableClass("Timer", "value"),
  segment: stableClass("Timer", "segment"),
  separator: stableClass("Timer", "separator"),
  control: stableClass("Timer", "control"),
};
Timer.extend = extend<TimerProps>;
Timer.withProps = withProps(Timer);
