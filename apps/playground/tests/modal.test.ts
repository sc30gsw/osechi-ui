import { expect, inject, test } from "vite-plus/test";
import { modalValues } from "#/src/sections/modal-setups.ts";
import { inEveryEngine, openPage } from "#/tests/support/playground.ts";
import { urlOfSections, withParameter } from "#/tests/support/shows-only.ts";

const url = urlOfSections(inject("playgroundUrl"), "../src/sections/ModalSection.tsx");

inEveryEngine((browser) => {
  test("a page whose Modal is open on load holds no dialog with scripts turned off", async () => {
    const { page, close } = await openPage(
      browser(),
      withParameter(url, modalValues.openParameter),
      {
        javaScriptEnabled: false,
      },
    );

    expect(await page.locator(".osechi-Modal-content").count()).toBe(0);

    await close();
  });
});
