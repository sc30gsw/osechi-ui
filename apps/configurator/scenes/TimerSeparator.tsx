import { Timer, type TimerSeparatorProps } from "@osechi/core";

export function Demo(props: TimerSeparatorProps) {
  return (
    <Timer startMs={90_000}>
      <Timer.Segment type="minutes" />
      <Timer.Separator {...props} />
      <Timer.Segment type="seconds" />
    </Timer>
  );
}
