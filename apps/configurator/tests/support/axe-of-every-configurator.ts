import { expect, test } from "vite-plus/test";
import { configuredComponents } from "#/tests/support/inputs.ts";
import { mountsOfEachTest } from "#/tests/support/each-test.ts";
import { groupsAreOpen, openEveryGroup } from "#/tests/support/mount.tsx";
import { violationsIn } from "../../../../tests/support/axe-with-our-rules.ts";

export function everyConfiguratorPassesAxeIn(
  scheme: "light" | "dark",
  components: readonly (typeof configuredComponents)[number][],
): void {
  const { mount } = mountsOfEachTest();

  test("axe is given configurators to scan", () => {
    expect(configuredComponents.length).toBeGreaterThan(0);
  });

  for (const name of components) {
    test(`axe finds no violation of WCAG 2 A or AA in the configurator of ${name}, every group open, in the ${scheme} scheme`, async () => {
      const host = mount(name, scheme);
      openEveryGroup(host);
      await groupsAreOpen(host);
      const violations = await violationsIn(host);
      expect(
        violations.map(
          ({ id, nodes }) => `${id} at ${nodes.map(({ target }) => target.join(" ")).join(", ")}`,
        ),
      ).toEqual([]);
    });
  }
}
