import { describe, inject, test } from "vite-plus/test";
import { expectTheBoxCascade, viewportHeight, viewports } from "#/tests/support/box-cascade.ts";
import { inEveryEngine, openPage } from "#/tests/support/playground.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  describe.each(viewports)("a Box %s", (_, width, fromMd) => {
    test(
      "with scripts off, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md",
      { tags: ["rule:component-takes-style-prop"] },
      async () => {
        const { page, expected, close } = await openPage(browser(), url, {
          javaScriptEnabled: false,
          viewport: { width, height: viewportHeight },
        });
        try {
          await expectTheBoxCascade({ page, expected, fromMd });
        } finally {
          await close();
        }
      },
    );
  });
});
