import { getTimeRange, TimeGrid, type TimeGridProps } from "@osechi/dates";
import { createSignal } from "solid-js";

const times = getTimeRange({ startTime: "10:00", endTime: "15:00", interval: "01:00" });

export function Demo(props: TimeGridProps) {
  const [time, setTime] = createSignal<string | null>(null);
  return (
    <>
      <TimeGrid {...props} data={times} onChange={(chosen) => setTime(chosen)} />
      <p>The last press asked for: {time() ?? "nothing yet"}</p>
    </>
  );
}
