import { AppShell, type AppShellSectionProps, Box } from "@osechi/core";

export function Demo(props: AppShellSectionProps) {
  return (
    <Box h={280} w="100%" style={{ contain: "paint" }}>
      <AppShell mode="static" navbar={{ width: 140, breakpoint: 200 }} padding="sm">
        <AppShell.Navbar aria-label="Pages">
          <AppShell.Section p="sm">Osechi Tours</AppShell.Section>
          <AppShell.Section {...props}>Orders</AppShell.Section>
          <AppShell.Section p="sm">Sign out</AppShell.Section>
        </AppShell.Navbar>
        <AppShell.Main>Your orders</AppShell.Main>
      </AppShell>
    </Box>
  );
}
