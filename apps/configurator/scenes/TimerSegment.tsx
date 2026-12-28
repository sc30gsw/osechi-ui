import { Timer, type TimerSegmentProps } from "@osechi/core";

export function Demo(props: TimerSegmentProps) {
  return (
    <Timer startMs={93_784_005}>
      <Timer.Segment {...props} />
    </Timer>
  );
}
