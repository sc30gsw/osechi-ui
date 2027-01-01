import { SegmentedControl, type SegmentedControlProps } from "@osechi/core";

export function Demo(props: SegmentedControlProps) {
  return <SegmentedControl {...props} data={["Day", "Week", "Month"]} />;
}
