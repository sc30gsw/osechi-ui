import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { children } from "solid-js";
import { rendersSomething } from "#/src/renders-something.ts";
import {
  createParts,
  defaultsOf,
  type ElementProps,
  extend,
  withDefaults,
  withProps,
} from "#/src/parts.ts";
import { stableClass } from "#/src/stable-class.ts";
import { useTimer } from "#/src/timer-context.ts";

const styles = stylex.create({
  root: {
    display: "inline-block",
    opacity: 0.65,
  },
});

export type TimerSeparatorProps = ElementProps<
  "span",
  typeof styles,
  {
    /** What it shows between two segments, `:` unless given. Assistive technology does not read it. */
    children?: JSX.Element;
  }
>;

const defaults = defaultsOf<TimerSeparatorProps>("TimerSeparator")({});

export function TimerSeparator(rawProps: TimerSeparatorProps) {
  const props = withDefaults(defaults, rawProps);
  const timer = useTimer("Timer.Separator");
  const { root } = createParts("TimerSeparator", styles, props, {
    keep: ["aria-hidden", "children"],
    carried: timer.carried({ root: "separator" }),
  });
  const given = children(() => props.children);
  return (
    <span {...root} aria-hidden="true">
      {rendersSomething(given()) ? given() : ":"}
    </span>
  );
}

TimerSeparator.classes = { root: stableClass("TimerSeparator", "root") };
TimerSeparator.extend = extend<TimerSeparatorProps>;
TimerSeparator.withProps = withProps(TimerSeparator);
