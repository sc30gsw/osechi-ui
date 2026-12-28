import type { Page } from "playwright";
import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import {
  caseName,
  collapseText,
  envCases,
  envId,
  portalledText,
  toggleName,
} from "#/src/sections/env-setups.ts";

const test = base.extend(showsOnly("../src/sections/EnvSection.tsx"));

const component = "OsechiProvider env";
const [normal, tested] = envCases;

function sectionOf(page: Page, label: string) {
  return page.getByRole("region", { name: caseName(label) });
}

function transitionOf(page: Page, label: string) {
  return sectionOf(page, label)
    .getByText(collapseText(label))
    .evaluate((element) => getComputedStyle(element).transitionDuration);
}

async function portalledInPlace(page: Page, label: string) {
  return (await sectionOf(page, label).getByText(portalledText(label)).count()) === 1;
}

async function portalledInBody(page: Page, label: string) {
  return (await page.locator("[data-portal]", { hasText: portalledText(label) }).count()) === 1;
}

describe("a provider's env in a freshly hydrated page", () => {
  test(
    "the test environment renders a portal in place and gives a Collapse no transition, the default one moves the portal to the body and keeps the transition",
    { tags: ["rule:provider-env-test"] },
    async ({ browser, hydrated }) => {
      await focusOn(browser, envId, component);
      const page = playwrightPage(hydrated);

      await expect.poll(() => transitionOf(page, normal.label)).toBe("3s");
      await caption(
        browser,
        component,
        "Step 1. Before: two providers, one in the default environment and one in the test environment, each hold a Collapse and a portal.",
      );
      await expect.poll(() => portalledInBody(page, normal.label)).toBe(true);
      expect(await portalledInPlace(page, normal.label)).toBe(false);
      expect(await portalledInPlace(page, tested.label)).toBe(true);
      expect(await portalledInBody(page, tested.label)).toBe(false);
      await caption(
        browser,
        component,
        "Step 2. After rendering: the default environment's portal is in the body, the test environment's portal stands in its own section.",
      );

      expect(await transitionOf(page, tested.label)).toBe("0s");
      expect(await transitionOf(page, normal.label)).toBe("3s");
      await caption(
        browser,
        component,
        "Step 3. The test environment's Collapse transitions in 0s, the default environment's in 3s.",
      );

      await sectionOf(page, tested.label)
        .getByRole("button", { name: toggleName(tested.label) })
        .click();
      await sectionOf(page, normal.label)
        .getByRole("button", { name: toggleName(normal.label) })
        .click();
      await caption(
        browser,
        component,
        "Step 4. After pressing both toggles: the test environment's Collapse is shut at once, the default environment's is still closing.",
      );
      await expect
        .poll(() =>
          sectionOf(page, tested.label)
            .getByText(collapseText(tested.label))
            .evaluate((element) => Math.round(element.getBoundingClientRect().height * 100) / 100),
        )
        .toBe(0);
      expect(
        await sectionOf(page, normal.label)
          .getByText(collapseText(normal.label))
          .evaluate((element) => element.getBoundingClientRect().height),
      ).toBeGreaterThan(0);
    },
  );
});
