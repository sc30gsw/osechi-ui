import { AppShell, type AppShellHeaderProps, Box } from "@osechi/core";

export function Demo(props: AppShellHeaderProps) {
  return (
    <Box h={280} w="100%" style={{ contain: "paint" }}>
      <AppShell mode="static" header={{ height: 48 }} padding="sm">
        <AppShell.Header {...props}>Osechi Tours</AppShell.Header>
        <AppShell.Main>Your orders</AppShell.Main>
      </AppShell>
    </Box>
  );
}
