import { Timeline, type TimelineItemProps } from "@osechi/core";

export function Demo(props: TimelineItemProps) {
  return (
    <Timeline w="100%" active={1}>
      <Timeline.Item {...props}>At nine</Timeline.Item>
      <Timeline.Item title="Packed">At noon</Timeline.Item>
      <Timeline.Item title="Delivered">Tomorrow</Timeline.Item>
    </Timeline>
  );
}
