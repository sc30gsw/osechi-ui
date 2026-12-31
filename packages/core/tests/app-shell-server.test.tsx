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
  expect(html).toContain("@media");
  expect(html.match(/role="separator"/g)).toHaveLength(1);
  expect(html).toContain('aria-valuenow="320"');
});
