import { AppShell, type AppShellFooterProps, Box } from "@osechi/core";

export function Demo(props: AppShellFooterProps) {
  return (
    <Box h={280} w="100%" style={{ contain: "paint" }}>
      <AppShell mode="static" footer={{ height: 48 }} padding="sm">
        <AppShell.Main>Your orders</AppShell.Main>
        <AppShell.Footer {...props}>30 orders</AppShell.Footer>
      </AppShell>
    </Box>
  );
}
