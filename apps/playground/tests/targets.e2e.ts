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
const targets: Target[] = [
  { role: "textbox", name: "Email" },
  { role: "button", name: "Default" },
  { text: "Toggle" },
  { role: "link", name: "Inline centered link" },
  ...sectioned.map((name): Target => ({ role: "tab", name })),
  { role: "tab", name: `In ${tabNames.controlled.inbox}` },
];

describe("styleOf reads the element the runner's own locator finds", () => {
  test("for a name from aria-label, from text, from flex children, beside a hidden arrow and for a role-less summary, the locator finds one element and styleOf reads its style", async ({
    screen,
    styleOf,
  }) => {
    expect(sectioned.length).toBeGreaterThan(1);
    for (const target of targets) {
      await expect(located(screen, target)).toHaveCount(1);
      expect(await styleOf(target, "display")).not.toBe("");
    }
  });
});
