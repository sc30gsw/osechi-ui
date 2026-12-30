import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import { loadedSteppers } from "#/src/sections/stepper-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { settled } from "#/tests/support/settled.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/StepperLoadedSection.tsx"));

const component = "Stepper";
const sectionId = "stepper-loaded";
const { activeStep, eachStep, oneStep, stepProps } = loadedSteppers;

const cases = [
  {
    what: "steps made for each loaded name",
    shown: "名前ごとに作った手順",
    image: "each-loaded-name",
    name: eachStep,
    first: "Cart",
    second: "Address",
  },
  {
    what: "a step shown by loaded data",
    shown: "データで出した手順",
    image: "a-loaded-step",
    name: oneStep,
    first: "Cart",
    second: "Gift",
  },
  {
    what: "an active step from loaded data",
    shown: "データで決めた今の手順",
    image: "a-loaded-active-step",
    name: activeStep,
    first: "Address",
    second: "Cart",
  },
  {
    what: "a label and a press allowed by loaded data",
    shown: "名前と、押せるかどうかをデータで決めた手順",
    image: "loaded-step-props",
    name: stepProps,
    first: "Cart",
    second: "Address",
  },
] as const;

describe("a Stepper of loaded data in a freshly hydrated page", () => {
  for (const { what, shown, image, name, first, second } of cases) {
    test(`takes a press on each step and shows its content, with ${what}`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, sectionId, component);
      const page = playwrightPage(hydrated);
      const section = inSection(page, sectionId);
      const stepper = section.locator(`[data-testid="${name}"]`);
      const active = () => stepper.locator('[aria-current="step"]').textContent();
      const contents = () => stepper.locator(".osechi-Stepper-content").allTextContents();

      const still = { image, parts: [stepper] };
      await caption(browser, component, `${shown}：押す前：今の手順は ${first}。`, still);
      expect(await stepper.getByRole("button").count()).toBe(3);
      expect(await active()).toContain(first);
      expect(await contents()).toEqual([`Content of ${first}`]);

      for (const label of [second, "Payment"]) {
        await stepper.getByRole("button").filter({ hasText: label }).click();
        await settled(page);
        await caption(browser, component, `${label} を押した後：${label} の中身が出た。`, still);
        await expect.poll(active).toContain(label);
        expect(await contents()).toEqual([`Content of ${label}`]);
      }
    });
  }
});
