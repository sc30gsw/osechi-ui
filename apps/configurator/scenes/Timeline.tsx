import { Timeline, type TimelineProps } from "@osechi/core";

export function Demo(props: TimelineProps) {
  return (
    <Timeline w="100%" {...props}>
      <Timeline.Item title="Ordered">At nine</Timeline.Item>
      <Timeline.Item title="Packed">At noon</Timeline.Item>
      <Timeline.Item title="Delivered">Tomorrow</Timeline.Item>
    </Timeline>
  );
}
