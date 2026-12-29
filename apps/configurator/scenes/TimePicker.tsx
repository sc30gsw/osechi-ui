import { TimePicker, type TimePickerProps } from "@osechi/dates";
import { createSignal } from "solid-js";

export function Demo(props: TimePickerProps) {
  const [time, setTime] = createSignal("");
  return (
    <>
      <TimePicker {...props} onChange={(chosen) => setTime(chosen)} />
      <p>Chosen: {time() || "nothing yet"}</p>
    </>
  );
}
