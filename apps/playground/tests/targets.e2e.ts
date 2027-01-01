import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { readdirSync } from "node:fs";
import type { Page } from "playwright";
import { sectionFileName } from "#/src/section-order.ts";
import { styledItems } from "#/src/sections/accordion-setups.ts";
import { tabNames, tabsSectionId, tabsSetups } from "#/src/sections/tabs-setups.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { located, test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsSections } from "#/tests/support/shows-only.ts";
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

const test = base.extend(
  showsSections([
    "AccordionSection",
    "ButtonSection",
    "CenterSection",
    "TabsSection",
    "TextInputSection",
  ]),
);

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

const sectionsOnOnePage = 9;
const sections = readdirSync(new URL("../src/sections/", import.meta.url))
  .filter((file) => file.endsWith("Section.tsx"))
  .map(sectionFileName);
const pages = Array.from({ length: Math.ceil(sections.length / sectionsOnOnePage) }, (_, at) =>
  sections.slice(at * sectionsOnOnePage, (at + 1) * sectionsOnOnePage),
);

for (const shown of pages) {
  const onThePage = base.extend(showsSections(shown));

  onThePage(
    `for every role and name in the accessibility tree of ${shown.join(", ")}, the style read through the element number is the style of the element getByRole finds, and the read fails where a locator finds several`,
    { tags: ["rule:e2e-suite-config-ts"] },
    async ({ hydrated }) => {
      const page = playwrightPage(hydrated);
      const pairs = rolesAndNamesOf(await page.locator("body").ariaSnapshot());

      let read = 0;

      for (const [role, name] of pairs) {
        const found = page.getByRole(role as Parameters<Page["getByRole"]>[0], {
          name,
          exact: true,
        });
        if ((await found.count()) === 1) {
          read += 1;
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
          const failure = await failureOf(() => styleThroughTheNumber(hydrated, found, "display"));
          expect(failure.failed ? String(failure.error) : "").toMatch(
            /a target names \d+ elements/,
          );
        }
      }

      expect(read).toBeGreaterThan(shown.length);
    },
  );
}

base.extend(showsSections(["TabsSection"]))(
  "the style of a locator that finds several tabs is refused",
  { tags: ["rule:e2e-suite-config-ts"] },
  async ({ hydrated }) => {
    const tabs = inSection(playwrightPage(hydrated), tabsSectionId).getByRole("tab");

    expect(await tabs.count()).toBeGreaterThan(1);
    const failure = await failureOf(() => styleThroughTheNumber(hydrated, tabs, "display"));
    expect(failure.failed ? String(failure.error) : "").toMatch(/a target names \d+ elements/);
  },
);
