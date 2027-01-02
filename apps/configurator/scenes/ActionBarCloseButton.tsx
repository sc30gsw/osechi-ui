import { ActionBar, type ActionBarCloseButtonProps, Box } from "@osechi/core";

export function Demo(props: ActionBarCloseButtonProps) {
  return (
    <Box h={120} w="100%" style={{ contain: "paint" }}>
      <ActionBar opened withinPortal={false} aria-label="Selected rows">
        3 selected
        <ActionBar.CloseButton {...props} />
      </ActionBar>
    </Box>
  );
}
