import { AppShell, type AppShellMainProps, Box } from "@osechi/core";

export function Demo(props: AppShellMainProps) {
  return (
    <Box h={280} w="100%" style={{ contain: "paint" }}>
      <AppShell mode="static" header={{ height: 48 }} padding="sm">
        <AppShell.Header p="sm">Osechi Tours</AppShell.Header>
        <AppShell.Main {...props}>Your orders</AppShell.Main>
      </AppShell>
    </Box>
  );
}
