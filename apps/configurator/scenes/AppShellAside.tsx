import { AppShell, type AppShellAsideProps, Box } from "@osechi/core";

export function Demo(props: AppShellAsideProps) {
  return (
    <Box h={280} w="100%" style={{ contain: "paint" }}>
      <AppShell mode="static" aside={{ width: 140, breakpoint: 200 }} padding="sm">
        <AppShell.Main>Your orders</AppShell.Main>
        <AppShell.Aside {...props}>On this page</AppShell.Aside>
      </AppShell>
    </Box>
  );
}
