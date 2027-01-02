import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { components } from "#/tests/fixtures.ts";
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
