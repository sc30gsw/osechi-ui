import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  fileSizeAtFirst,
  fileSizeNames,
  fileSizeSectionId,
  fileSizeSettings,
} from "#/src/sections/file-size-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/FileSizeSection.tsx"));

const component = "FileSize";

describe("the file size that the playground writes as text", () => {
  test("typing a number of bytes writes it in the unit that fits, in the text and in the name of the button", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, fileSizeSectionId, component);
    const section = inSection(playwrightPage(hydrated), fileSizeSectionId);
    const text = section.getByRole("status", { name: fileSizeNames.written, exact: true });
    const bytes = section.getByRole("spinbutton", { name: fileSizeNames.bytes, exact: true });
    const download = section.getByRole("button");

    await caption(browser, component, `Before: 1450000 bytes read ${fileSizeAtFirst.written}.`);
    expect(await text.textContent()).toBe(fileSizeAtFirst.written);
    expect(await download.getAttribute("aria-label")).toBe(fileSizeAtFirst.download);

    await bytes.fill("4800000000");
    await expect.poll(() => text.textContent()).toBe("4.8 GB");
    expect(await download.getAttribute("aria-label")).toBe("Download, 4.8 gigabytes");
    await caption(browser, component, "After: 4800000000 bytes read 4.8 GB.");

    await bytes.fill("");
    await expect.poll(() => text.textContent()).toBe("");
    await caption(browser, component, "With no number, nothing is written.");
  });

  for (const { name, written } of fileSizeSettings) {
    test(`${name} writes the size as ${written} when it is switched on, and as before when it is switched off`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, fileSizeSectionId, component);
      const section = inSection(playwrightPage(hydrated), fileSizeSectionId);
      const text = section.getByRole("status", { name: fileSizeNames.written, exact: true });
      const setting = section.getByRole("checkbox", { name, exact: true });
      const shown = async () => (await text.textContent())?.replace(/\s/, " ");

      await caption(browser, component, `Before: the size reads ${fileSizeAtFirst.written}.`);
      expect(await shown()).toBe(fileSizeAtFirst.written);
      await setting.check();
      await expect.poll(shown).toBe(written);
      await caption(browser, component, `After: ${name} writes it ${written}.`);
      await setting.uncheck();
      await expect.poll(shown).toBe(fileSizeAtFirst.written);
    });
  }
});
