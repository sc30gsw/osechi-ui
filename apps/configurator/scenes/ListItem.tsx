import { List, type ListItemProps } from "@osechi/core";

export function Demo(props: ListItemProps) {
  return (
    <List>
      <List.Item>Fill the tray with soil</List.Item>
      <List.Item {...props}>Water the seeds</List.Item>
      <List.Item>Wait for the first leaves</List.Item>
    </List>
  );
}
