import { Drawer, type DrawerProps, TextInput } from "@osechi/core";

export function Demo(props: DrawerProps) {
  return (
    <Drawer {...props}>
      <TextInput aria-label="Name" />
    </Drawer>
  );
}
