import { expect, test } from "vite-plus/test";
import { settled } from "#/tests/pin-input-pages.tsx";
import { serverPage } from "#/tests/server-page.ts";

async function expectEarlyPressKept(component: string) {
  for (const readOnly of [false, true]) {
    const { host, hydrate } = await serverPage(component, { label: "Tea", readOnly });
    const input = host.querySelector("input") as HTMLInputElement;
    input.click();
    expect(input.checked, "before").toBe(true);
    hydrate();
    await settled();
    expect(input.checked, readOnly ? "read-only" : "writable").toBe(!readOnly);
  }
}

test("a press on a Checkbox before the page hydrates stays, and a read-only one takes it back", () =>
  expectEarlyPressKept("Checkbox"));

test("a press on a Switch before the page hydrates stays, and a read-only one takes it back", () =>
  expectEarlyPressKept("Switch"));

test("a press on a Radio before the page hydrates stays, and a read-only one takes it back", () =>
  expectEarlyPressKept("Radio"));

test("a read-only Checkbox that its app holds shows what the app holds after an early press", async () => {
  const { host, hydrate } = await serverPage("Checkbox", { checked: true, readOnly: true });
  const input = host.querySelector("input") as HTMLInputElement;
  input.click();
  hydrate();
  await settled();
  expect(input.checked).toBe(true);
});
