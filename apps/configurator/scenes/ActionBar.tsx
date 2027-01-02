import { ActionBar, type ActionBarProps, Box, Button } from "@osechi/core";

export function Demo(props: ActionBarProps) {
  return (
    <Box h={160} w="100%" p="md" style={{ contain: "paint" }}>
      Your orders
      <ActionBar {...props}>
        3 selected
        <ActionBar.Divider />
        <Button>Delete</Button>
        <ActionBar.CloseButton />
      </ActionBar>
    </Box>
  );
}
