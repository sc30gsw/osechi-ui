import { expect, inject, test } from "vite-plus/test";
import { computed, inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/TextInputSection.tsx");

inEveryEngine((browser) => {
  test("a text input has the library's background with scripts turned off", async () => {
    const { page, expected, close } = await openPage(browser(), url, { javaScriptEnabled: false });

    await expect
      .poll(() => computed(page.getByRole("textbox", { name: "Email" }), "background-color"))
      .toBe(expected("--osechi-color-surface"));

    await close();
  });
});
