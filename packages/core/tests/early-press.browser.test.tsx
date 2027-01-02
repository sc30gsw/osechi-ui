import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { serverPage } from "#/tests/server-page.ts";

test.for([
  { component: "Radio", readOnly: true, isOn: false },
  { component: "Radio", readOnly: false, isOn: true },
  { component: "Switch", readOnly: true, isOn: false },
  { component: "Switch", readOnly: false, isOn: true },
])(
  "a $component with readOnly $readOnly that is pressed before the page hydrates is then on: $isOn",
  async ({ component, readOnly, isOn }) => {
    const { host, hydrate } = await serverPage(component, { label: "Wi-Fi", readOnly });
    const input = host.querySelector("input");
    await userEvent.click(host.querySelector("label") ?? host);
    expect(input?.checked, "before").toBe(true);
    hydrate();
    await new Promise((resolve) => setTimeout(resolve));
    expect([input?.isConnected, input?.checked], "after").toEqual([true, isOn]);
  },
);
