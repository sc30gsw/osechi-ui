import * as stylex from "@stylexjs/stylex";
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
import { padded, type TimerValue } from "#/src/timer-value.ts";
import { tokens } from "#/src/tokens.stylex.ts";

const styles = stylex.create({
  root: {
    fontWeight: tokens["--osechi-font-weight-bold"],
  },
});

export type TimerSegmentProps = ElementProps<
  "span",
  typeof styles,
  {
    /** The unit it shows. */
    type: Exclude<keyof TimerValue, "totalMs">;
    /** The fewest digits, filled with zeros in front. 3 for `milliseconds` and 2 for the rest unless given. */
    pad?: number;
    children?: never;
  }
>;

const defaults = defaultsOf<TimerSegmentProps>("TimerSegment")({});

export function TimerSegment(rawProps: TimerSegmentProps) {
  const props = withDefaults(defaults, rawProps);
  const timer = useTimer("Timer.Segment");
  const { root } = createParts("TimerSegment", styles, props, {
    keep: ["children", "pad", "type"],
    mod: () => ({ segment: props.type }),
    carried: timer.carried({ root: "segment" }),
  });
  const digits = () => props.pad ?? (props.type === "milliseconds" ? 3 : 2);
  return <span {...root}>{padded(timer.controller().value()[props.type], digits())}</span>;
}

TimerSegment.classes = { root: stableClass("TimerSegment", "root") };
TimerSegment.extend = extend<TimerSegmentProps>;
TimerSegment.withProps = withProps(TimerSegment);
