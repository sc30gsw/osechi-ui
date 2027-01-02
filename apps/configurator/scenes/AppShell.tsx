import { AppShell, type AppShellProps, Box } from "@osechi/core";

export function Demo(props: AppShellProps) {
  return (
    <Box h={280} w="100%" style={{ contain: "paint" }}>
      <AppShell {...props}>
        <AppShell.Header p="sm">Osechi Tours</AppShell.Header>
        <AppShell.Navbar p="sm" aria-label="Pages">
          Orders
        </AppShell.Navbar>
        <AppShell.Main>Your orders</AppShell.Main>
      </AppShell>
    </Box>
  );
}
