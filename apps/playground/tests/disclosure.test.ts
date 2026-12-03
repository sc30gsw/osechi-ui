import { paletteToken, primaryPalette } from "../../../packages/core/src/color-table";
import { afterAll, beforeAll, describe, expect, inject, test } from "vite-plus/test";
import { computed, inEveryEngine, type OpenPage, openPage } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  test("a disclosure opens with scripts turned off", async () => {
    const { page, expected, close } = await openPage(browser(), url, { javaScriptEnabled: false });
    const summary = page.locator("summary").filter({ hasText: "Toggle" });

    await summary.click();

    await expect.poll(() => page.getByText("Hidden content").isVisible()).toBe(true);
    expect(await computed(summary, "background-color")).toBe(
      expected(paletteToken(primaryPalette, "6")),
    );

    await close();
  });

  describe("a Disclosure's parts with scripts off", () => {
    let opened: OpenPage;

    beforeAll(async () => {
      opened = await openPage(browser(), url, { javaScriptEnabled: false });
    });

    afterAll(async () => {
      await opened.close();
    });

    test("scripts off: a part's styles beat the library and the consumer's class, closed and open", async () => {
      const summary = opened.page.locator("summary").filter({ hasText: "Styled parts" });

      expect(
        await computed(summary, "background-color"),
        "styles.summary beats both the .danger class that classes.summary names and the library's background",
      ).toBe(opened.expected("partBackground"));
      expect(
        await computed(summary, "color"),
        "styles.summary beats the library's text colour",
      ).toBe(opened.expected("partText"));
      expect(
        await computed(summary, "outline-style"),
        "the .outlined class that classes.summary names still applies",
      ).toBe("solid");
      expect(await computed(summary, "cursor"), "the library's cursor stays").toBe("pointer");

      await summary.click();
      await expect
        .poll(() => opened.page.getByText("Content of the styled parts").isVisible())
        .toBe(true);

      expect(
        await computed(summary, "background-color"),
        "styles.summary beats the library's open background",
      ).toBe(opened.expected("partBackground"));
      expect(
        await computed(summary, "color"),
        "styles.summary beats the library's open text colour",
      ).toBe(opened.expected("partText"));
    });
  });
});
