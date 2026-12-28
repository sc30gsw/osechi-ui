import { Timer, type TimerControlProps } from "@osechi/core";

export function Demo(props: TimerControlProps) {
  return (
    <Timer countdown startMs={90_000}>
      <Timer.Segment type="minutes" />
      <Timer.Separator />
      <Timer.Segment type="seconds" />
      <Timer.Control {...props}>Start</Timer.Control>
    </Timer>
  );
}
