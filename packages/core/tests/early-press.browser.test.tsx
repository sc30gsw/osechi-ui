import { expect, test } from "vite-plus/test";
import { components } from "#/tests/fixtures.ts";
import { serverPage } from "#/tests/server-page.ts";

const pressedEarly = components
  .filter(([, { takesAPressBeforeItHydrates }]) => takesAPressBeforeItHydrates)
  .map(([name]) => name);

const inTheNextTask = () => new Promise((resolve) => setTimeout(resolve));

test.each(pressedEarly)(
  "a press on a readOnly %s before the page hydrates is undone when it does",
  async (component) => {
    const { host, hydrate } = await serverPage(component, { readOnly: true });
    const input = host.querySelector("input") as HTMLInputElement;
    input.click();
    expect(input.checked, "pressed").toBe(true);
    hydrate();
    await inTheNextTask();
    expect(input.isConnected, "the input of the server").toBe(true);
    expect(input.checked, "hydrated").toBe(false);
  },
);

test.each(pressedEarly)("a press on a %s before the page hydrates is kept", async (component) => {
  const { host, hydrate } = await serverPage(component, {});
  const input = host.querySelector("input") as HTMLInputElement;
  input.click();
  hydrate();
  await inTheNextTask();
  expect(input.checked).toBe(true);
});
