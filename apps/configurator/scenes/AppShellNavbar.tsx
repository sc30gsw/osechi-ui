import { AppShell, type AppShellNavbarProps, Box } from "@osechi/core";

export function Demo(props: AppShellNavbarProps) {
  return (
    <Box h={280} w="100%" style={{ contain: "paint" }}>
      <AppShell mode="static" navbar={{ width: 140, breakpoint: 200 }} padding="sm">
        <AppShell.Navbar {...props}>Orders</AppShell.Navbar>
        <AppShell.Main>Your orders</AppShell.Main>
      </AppShell>
    </Box>
  );
}
