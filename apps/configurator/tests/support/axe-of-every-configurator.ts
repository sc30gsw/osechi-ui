import axe from "axe-core";
import { expect, test } from "vite-plus/test";
import { configuredComponents } from "#/tests/support/inputs.ts";
import { mountsOfEachTest } from "#/tests/support/each-test.ts";
import { openEveryGroup, overflowingRegionsBecomeTabStops } from "#/tests/support/mount.tsx";
import { wcag2AAndAATags } from "../../../../tests/support/browser-gates.ts";
import { colorContrastRule } from "../../../../tests/support/contrast-exceptions.ts";

export function everyConfiguratorPassesAxeIn(scheme: "light" | "dark"): void {
  const { mount } = mountsOfEachTest();

  for (const name of configuredComponents) {
    test(`axe finds no violation of WCAG 2 A or AA in the configurator of ${name}, every group open, in the ${scheme} scheme`, async () => {
      axe.configure({ rules: [colorContrastRule] });
      try {
        const host = mount(name, scheme);
        openEveryGroup(host);
        await overflowingRegionsBecomeTabStops();
        const { violations } = await axe.run(host, {
          runOnly: { type: "tag", values: wcag2AAndAATags },
        });
        expect(
          violations.map(
            ({ id, nodes }) => `${id} at ${nodes.map(({ target }) => target.join(" ")).join(", ")}`,
          ),
        ).toEqual([]);
      } finally {
        axe.reset();
      }
    });
  }
}
