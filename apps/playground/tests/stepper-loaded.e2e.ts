import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { loadedSteppers } from "#/src/sections/stepper-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/StepperLoadedSection.tsx"));

const component = "Stepper";
const sectionId = "stepper-loaded";
const { activeStep, eachStep, oneStep, stepProps } = loadedSteppers;

const cases = [
  { what: "steps made for each loaded name", name: eachStep, first: "Cart", second: "Address" },
  { what: "a step shown by loaded data", name: oneStep, first: "Cart", second: "Gift" },
  { what: "an active step from loaded data", name: activeStep, first: "Address", second: "Cart" },
  {
    what: "a label and a press allowed by loaded data",
    name: stepProps,
    first: "Cart",
    second: "Address",
  },
] as const;

describe("a Stepper of loaded data in a freshly hydrated page", () => {
  for (const { what, name, first, second } of cases) {
    test(`takes a press on each step and shows its content, with ${what}`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, sectionId, component);
      const section = inSection(playwrightPage(hydrated), sectionId);
      const stepper = section.locator(`[data-testid="${name}"]`);
      const active = () => stepper.locator('[aria-current="step"]').textContent();
      const contents = () => stepper.locator(".osechi-Stepper-content").allTextContents();

      await caption(browser, component, `Before, with ${what}: ${first} is active.`);
      expect(await stepper.getByRole("button").count()).toBe(3);
      expect(await active()).toContain(first);
      expect(await contents()).toEqual([`Content of ${first}`]);

      for (const label of [second, "Payment"]) {
        await stepper.getByRole("button").filter({ hasText: label }).click();
        await caption(browser, component, `After a press on ${label}: it is active.`);
        await expect.poll(active).toContain(label);
        expect(await contents()).toEqual([`Content of ${label}`]);
      }
    });
  }
});
