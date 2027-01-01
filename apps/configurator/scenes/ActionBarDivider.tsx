import { ActionBar, type ActionBarDividerProps, Box, Button } from "@osechi/core";

export function Demo(props: ActionBarDividerProps) {
  return (
    <Box h={120} w="100%" style={{ contain: "paint" }}>
      <ActionBar opened withinPortal={false} aria-label="Selected rows">
        3 selected
        <ActionBar.Divider {...props} />
        <Button>Delete</Button>
      </ActionBar>
    </Box>
  );
}
