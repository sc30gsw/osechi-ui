import type { JSX } from "@solidjs/web";
import { defaultsOf, withDefaults } from "@osechi/core/authoring";
import { defaultAmPmLabels, timeLabel } from "#/src/internal-time-fields.ts";
import type { TimePickerAmPmLabels, TimePickerFormat } from "#/src/types.ts";

export type TimeValueProps = {
  /** The time to write: `HH:mm` or `HH:mm:ss`, or a `Date`, read in the time zone of the machine. A value with no hour or no minute writes nothing. */
  value: string | Date;
  /** The 24-hour clock, such as `18:30`, or the 12-hour one, such as `6:30 PM`. */
  format?: TimePickerFormat;
  /** What the 12-hour clock writes after the time, `AM` and `PM` unless given. */
  amPmLabels?: TimePickerAmPmLabels;
  /** Writes the seconds too, `00` where the value has none. */
  withSeconds?: boolean;
};

const defaults = defaultsOf<TimeValueProps>()({ format: "24h" });

/** Writes a time as text, with no element around it. */
export function TimeValue(rawProps: TimeValueProps): JSX.Element {
  const props = withDefaults(defaults, rawProps);
  return (
    <>
      {timeLabel(props.value, {
        format: props.format,
        amPmLabels: props.amPmLabels ?? defaultAmPmLabels,
        withSeconds: Boolean(props.withSeconds),
      })}
    </>
  );
}
