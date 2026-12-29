import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  timeValueAtFirst,
  timeValueNames,
  timeValueSectionId,
  timeValueSettings,
} from "#/src/sections/time-value-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/TimeValueSection.tsx"));

const component = "TimeValue";

describe("the time that the playground writes as text", () => {
  for (const { name, written } of timeValueSettings) {
    test(`${name} writes the time as ${written} when it is switched on, and as before when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, timeValueSectionId, component);
      const section = inSection(playwrightPage(hydrated), timeValueSectionId);
      const text = section.getByRole("status", { name: timeValueNames.written, exact: true });
      const setting = section.getByRole("checkbox", { name, exact: true });

      await caption(browser, component, `Before: the time is written ${timeValueAtFirst.written}.`);
      expect(await text.textContent()).toBe(timeValueAtFirst.written);
      await setting.check();
      await expect.poll(() => text.textContent()).toBe(written);
      await caption(browser, component, `After: ${name} writes it ${written}.`);
      await setting.uncheck();
      await expect.poll(() => text.textContent()).toBe(timeValueAtFirst.written);
    });
  }
});
