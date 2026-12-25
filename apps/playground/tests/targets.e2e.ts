import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Page } from "playwright";
import { styledItems } from "#/src/sections/accordion-setups.ts";
import { tabNames, tabsSetups } from "#/src/sections/tabs-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { located, test } from "#/tests/support/e2e-playground.ts";
import {
  stylesThroughTheNumber,
  styleThroughTheNumber,
  type Target,
} from "#/tests/support/targets.ts";

const accountTabs = tabsSetups[0]?.tabs ?? [];
const sectioned = accountTabs.flatMap(({ name, leftSection, rightSection }) =>
  leftSection === undefined && rightSection === undefined
    ? []
    : [[leftSection, name, rightSection].filter((part) => part !== undefined).join(" ")],
);
const targets: [Target, string][] = [
  [{ role: "textbox", name: "Email" }, "block"],
  [{ role: "button", name: "Default" }, "inline-flex"],
  [{ text: styledItems[0].panel }, "block"],
  [{ role: "link", name: "Inline centered link" }, "inline-flex"],
  ...sectioned.map((name): [Target, string] => [{ role: "tab", name }, "flex"]),
  [{ role: "tab", name: `In ${tabNames.controlled.inbox}` }, "flex"],
];

describe("styleOf reads the element the runner's own locator finds", () => {
  test(
    "for a name from aria-label, from text, from flex children, beside a hidden arrow and for the role-less text of a panel, the locator finds one element and styleOf reads its own display",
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

const targetRoles = new Set([
  "button",
  "checkbox",
  "dialog",
  "heading",
  "link",
  "region",
  "tab",
  "tabpanel",
  "textbox",
]);
const properties = ["display", "color", "border-top-color", "font-weight", "width"];
const snapshotLine = /^\s*- (\w+) "((?:[^"\\]|\\.)*)"/;

function rolesAndNamesOf(snapshot: string): [string, string][] {
  const pairs = new Set<string>();
  for (const line of snapshot.split("\n")) {
    const [, role, quoted] = snapshotLine.exec(line) ?? [];
    if (role !== undefined && quoted !== undefined && targetRoles.has(role)) {
      pairs.add(JSON.stringify([role, JSON.parse(`"${quoted}"`)]));
    }
  }
  return [...pairs].map((pair) => JSON.parse(pair));
}

async function failureOf(
  run: () => Promise<unknown>,
): Promise<{ failed: true; error: unknown } | { failed: false }> {
  try {
    await run();
  } catch (error) {
    return { failed: true, error };
  }
  return { failed: false };
}

test(
  "for every role and name in the playground's accessibility tree, the style read through the element number is the style of the element getByRole finds, and the read fails where a locator finds several",
  { tags: ["rule:e2e-suite-config-ts"], timeout: 360_000 },
  async ({ hydrated }) => {
    const page = playwrightPage(hydrated);
    const pairs = rolesAndNamesOf(await page.locator("body").ariaSnapshot());
    const counts = { one: 0, several: 0 };

    for (const [role, name] of pairs) {
      const found = page.getByRole(role as Parameters<Page["getByRole"]>[0], {
        name,
        exact: true,
      });
      const count = await found.count();
      if (count === 1) {
        counts.one += 1;
        expect(
          await stylesThroughTheNumber(hydrated, found, properties),
          `${role} "${name}" ${properties.join(", ")}`,
        ).toEqual(
          await found.evaluate((element, wanted) => {
            const style = getComputedStyle(element);
            return wanted.map((property) => style.getPropertyValue(property));
          }, properties),
        );
      } else {
        counts.several += 1;
        expect(
          (await failureOf(() => styleThroughTheNumber(hydrated, found, "display"))).failed,
        ).toBe(true);
      }
    }

    expect(pairs.length).toBeGreaterThan(50);
    expect(counts.one).toBeGreaterThan(50);
    expect(await page.getByRole("tab").count()).toBeGreaterThan(1);
    const failure = await failureOf(() =>
      styleThroughTheNumber(hydrated, page.getByRole("tab"), "display"),
    );
    expect(failure.failed).toBe(true);
    expect(failure.failed ? String(failure.error) : "").toContain("strict mode violation");
  },
);
