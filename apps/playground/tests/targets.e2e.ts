import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { tabNames, tabsSetups } from "#/src/sections/tabs-setups.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import type { Target } from "#/tests/support/targets.ts";

const accountTabs = tabsSetups[0]?.tabs ?? [];
const sectioned = accountTabs.flatMap(({ name, leftSection, rightSection }) =>
  leftSection === undefined && rightSection === undefined
    ? []
    : [[leftSection, name, rightSection].filter((part) => part !== undefined).join(" ")],
);
const targets: [Target, string][] = [
  [{ role: "textbox", name: "Email" }, "inline-block"],
  [{ role: "button", name: "Default" }, "inline-block"],
  [{ text: "Toggle" }, "list-item"],
  [{ role: "link", name: "Inline centered link" }, "inline-flex"],
  ...sectioned.map((name): [Target, string] => [{ role: "tab", name }, "flex"]),
  [{ role: "tab", name: `In ${tabNames.controlled.inbox}` }, "flex"],
];

describe("styleOf reads the element the runner's own locator finds", () => {
  test(
    "for a name from aria-label, from text, from flex children, beside a hidden arrow and for a role-less summary, the locator finds one element and styleOf reads its own display",
    { tags: ["rule:e2e-suite-config-ts"] },
    async ({ screen, styleOf }) => {
      expect(sectioned.length).toBeGreaterThan(1);
      for (const [target, display] of targets) {
        await expect(located(screen, target)).toHaveCount(1);
        expect(await styleOf(target, "display"), JSON.stringify(target)).toBe(display);
      }
    },
  );

  test("styleOf waits for a target that renders after it is asked for, and reads that target", async ({
    hydrated,
    styleOf,
  }) => {
    await hydrated.evaluate(() => {
      setTimeout(() => {
        const late = document.createElement("button");
        late.textContent = "Rendered late";
        late.style.display = "inline-grid";
        document.body.append(late);
      }, 500);
      return null;
    });

    expect(await styleOf({ role: "button", name: "Rendered late" }, "display")).toBe("inline-grid");
  });
});
