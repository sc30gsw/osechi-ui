import { expect, test } from "vite-plus/test";
import { serverPage } from "#/tests/server-page.ts";

const settled = () => new Promise((resolve) => setTimeout(resolve));

test.each(["Checkbox", "Chip"])(
  "a press on a readOnly %s before the page hydrates is undone when it does",
  async (component) => {
    const { host, hydrate } = await serverPage(component, { readOnly: true });
    const input = host.querySelector("input") as HTMLInputElement;
    input.click();
    expect(input.checked, "pressed").toBe(true);
    hydrate();
    await settled();
    expect(input.isConnected, "the input of the server").toBe(true);
    expect(input.checked, "hydrated").toBe(false);
  },
);

test.each(["Checkbox", "Chip"])(
  "a press on a %s before the page hydrates is kept",
  async (component) => {
    const { host, hydrate } = await serverPage(component, {});
    const input = host.querySelector("input") as HTMLInputElement;
    input.click();
    hydrate();
    await settled();
    expect(input.checked).toBe(true);
  },
);
