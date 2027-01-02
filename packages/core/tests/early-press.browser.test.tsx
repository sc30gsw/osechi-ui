import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { components } from "#/tests/fixtures.ts";
import { settled } from "#/tests/pin-input-pages.tsx";
import { serverPage } from "#/tests/server-page.ts";

const cases = components.flatMap(([component, { elementProps, takesAPressBeforeItHydrates }]) =>
  takesAPressBeforeItHydrates
    ? [true, false].map((readOnly) => ({
        component,
        readOnly,
        isOn: !readOnly,
        text: "label" in elementProps ? { label: "Wi-Fi" } : { children: "Wi-Fi" },
      }))
    : [],
);

test.for(cases)(
  "a $component with readOnly $readOnly that is pressed before the page hydrates is then on: $isOn",
  async ({ component, readOnly, isOn, text }) => {
    const { host, hydrate } = await serverPage(component, { ...text, readOnly });
    const input = host.querySelector("input");
    await userEvent.click(host.querySelector("label") ?? host);
    expect(input?.checked, "before").toBe(true);
    hydrate();
    await new Promise((resolve) => setTimeout(resolve));
    expect([input?.isConnected, input?.checked], "after").toEqual([true, isOn]);
  },
);

test("a read-only Checkbox that its app holds shows what the app holds after an early press", async () => {
  const { host, hydrate } = await serverPage("Checkbox", { checked: true, readOnly: true });
  const input = host.querySelector("input") as HTMLInputElement;
  input.click();
  hydrate();
  await settled();
  expect(input.checked).toBe(true);
});
