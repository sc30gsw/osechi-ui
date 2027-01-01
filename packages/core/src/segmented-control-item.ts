import type { JSX } from "@solidjs/web";

export type SegmentedControlValue = string | number | boolean | bigint;

export type SegmentedControlItem<Value extends SegmentedControlValue = string> = {
  /** What the segment stands for. `onChange` gets it as it is, and a form sends it as text. */
  readonly value: Value;
  readonly label: JSX.Element;
  readonly disabled?: boolean;
};

export function segmentOf<Value extends SegmentedControlValue>(
  given: Value | SegmentedControlItem<Value>,
): SegmentedControlItem<Value> {
  return typeof given === "object" ? given : { value: given, label: String(given) };
}
