import { TimeGrid, type TimeGridProps } from "@osechi/dates";
import { createSignal } from "solid-js";

export function Demo(props: TimeGridProps) {
  const [time, setTime] = createSignal<string | null>(null);
  return (
    <>
      <TimeGrid {...props} onChange={(chosen) => setTime(chosen)} />
      <p>Chosen: {time() ?? "nothing yet"}</p>
    </>
  );
}
