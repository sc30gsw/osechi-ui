import { afterAll, beforeAll, describe, expect, inject, test } from "vite-plus/test";
import {
  BEHAVIOUR_SDK_LAYER,
  LIBRARY_CASCADE_LAYER,
} from "../../../packages/core/build-pipeline.mjs";
import { hostComponentLayer } from "../../../packages/core/src/layers.ts";
import { computed, inEveryEngine, openPage, type OpenPage } from "#/tests/support/playground.ts";
import { pageStyleRules, stylesAddedToThePage } from "#/tests/support/page-styles.ts";
import {
  runTimeWrites,
  writesOfTheLibraryAndTheAppAlone,
} from "#/tests/support/run-time-writes.ts";

const url = inject("playgroundUrl");

inEveryEngine((browser) => {
  describe("with scripts off", () => {
    let onPage: OpenPage;

    beforeAll(async () => {
      onPage = await openPage(browser(), url, { javaScriptEnabled: false }, { sentinels: false });
    });

    afterAll(async () => {
      await onPage.close();
    });

    test("a hidden element that a style prop gives a display with scripts off stays hidden, and one hidden until found is left to the browser", async () => {
      const { page } = onPage;

      expect(await computed(page.getByText("Hidden with a display"), "display")).toBe("none");
      expect(await computed(page.getByText("Hidden until found with a display"), "display")).toBe(
        "flex",
      );
    });

    test("before a script runs with scripts off, the page adds no style but the library's own, which it marks, and after it the page holds no rule, style, class or inert element but what the library, the SDK in its own layer, among them the hidden rule as the build reads it from the SDK, and the app give, and the linked stylesheet orders the SDK's layer before the library's", async () => {
      const { page } = onPage;
      const rules = await pageStyleRules(page);
      const linkedLayers = rules
        .filter(
          ({ addedAtRunTime, fromTheLibrary, layers }) =>
            !addedAtRunTime && !fromTheLibrary && layers.length > 0,
        )
        .map(({ layers }) => layers);

      expect(await runTimeWrites(page)).toEqual({
        ...writesOfTheLibraryAndTheAppAlone,
        theSdkAddedTheHiddenRuleTheBuildReadsFromIt: false,
      });
      expect(rules.filter(({ fromTheLibrary }) => fromTheLibrary)).not.toEqual([]);
      expect(await stylesAddedToThePage(page)).toEqual([]);
      expect([
        ...new Set(
          linkedLayers.filter(([host]) => host === hostComponentLayer).map(([, inner]) => inner),
        ),
      ]).toEqual([BEHAVIOUR_SDK_LAYER, LIBRARY_CASCADE_LAYER]);
    });
  });
});
