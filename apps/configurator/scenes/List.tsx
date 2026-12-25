import { List, type ListProps } from "@osechi/core";

export function Demo(props: ListProps) {
  return (
    <List {...props}>
      <List.Item>Fill the tray with soil</List.Item>
      <List.Item>
        Sow the seeds
        <List withPadding>
          <List.Item>Basil in the first row</List.Item>
          <List.Item>Mint in the second</List.Item>
        </List>
      </List.Item>
      <List.Item>Water them twice a day</List.Item>
    </List>
  );
}
