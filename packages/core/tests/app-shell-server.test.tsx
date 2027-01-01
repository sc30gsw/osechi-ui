import { renderToString } from "@solidjs/web";
import { afterEach, expect, test } from "vite-plus/test";
import { openSolidDiagnosticsGate } from "../../../tests/support/solid-diagnostics.ts";
import { AppShell, createAppShellResize } from "#/dist/index.js";

const gate = openSolidDiagnosticsGate();
afterEach(() => expect(gate.rotateDescribed()).toEqual([]));

test("the server draws each section at the size it was given or kept, with the room for it and its handle, so nothing moves on hydration", () => {
  const html = renderToString(() => {
    const resize = createAppShellResize({
      navbar: { min: 100, max: 400 },
      initialSizes: { navbar: 320 },
    });
    return (
      <AppShell
        header={{ height: 64 }}
        navbar={{ width: { base: 200, lg: 300 }, breakpoint: "sm", collapsed: { mobile: true } }}
        resize={resize}
      >
        <AppShell.Header>Osechi Tours</AppShell.Header>
        <AppShell.Navbar>Orders</AppShell.Navbar>
        <AppShell.Main>Your orders</AppShell.Main>
      </AppShell>
    );
  });

  expect(html).toMatch(/app-shell-header-(height|offset):\s*calc\(4rem/);
  expect(html).toMatch(/min\(calc\(20rem[^;]*100vw\)/);
  expect(html.match(/role="separator"/g)).toHaveLength(1);
  expect(html).toContain('aria-valuenow="320"');
});

function stylesDrawnFor(breakpoint: "sm" | 600): string {
  return renderToString(() => (
    <AppShell
      header={{ height: { base: 48, md: 64 } }}
      navbar={{ width: { base: 200, lg: 300 }, breakpoint }}
      padding="md"
    >
      <AppShell.Main>Your orders</AppShell.Main>
    </AppShell>
  ));
}

test("an AppShell adds rules to the page for a width of its own, and none for a breakpoint of the theme", () => {
  expect(stylesDrawnFor(600)).toContain("@media (min-width: 600px)");
  expect(stylesDrawnFor("sm")).not.toContain("<style");
});
