import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  monochromePanelId,
  type monochromePanels,
  monochromeSchemes,
  monochromeSectionId,
  monochromeSwitch,
} from "#/src/sections/monochrome-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/MonochromeSection.tsx"));

const said = {
  buttons: "Button と IconButton",
  controls: "Checkbox / Radio / Switch / Chip / Burger / Slider",
  signs: "Badge / Avatar / ThemeIcon / Alert / Mark など",
  places: "Tabs / Progress / Divider / Loader",
} as const satisfies Record<keyof typeof monochromePanels, string>;

describe("color set to monochrome on every coloured part in the playground", () => {
  for (const panel of Object.keys(said) as (keyof typeof said)[]) {
    test(`a press paints the parts of the ${panel} panel black in the light scheme and white in the dark`, async ({
      browser,
      hydrated,
    }) => {
      await focusOn(browser, monochromeSectionId, said[panel]);
      const section = inSection(playwrightPage(hydrated), monochromeSectionId);
      const parts = monochromeSchemes.map((scheme) =>
        section.getByTestId(monochromePanelId(panel, scheme)),
      );
      const still = { image: `mono-${panel}`, parts };
      const coloursOf = (at: number) =>
        parts[at].evaluate((root) => {
          const canvas = new OffscreenCanvas(1, 1).getContext("2d", { willReadFrequently: true });
          if (canvas === null) throw new Error("the browser gives no 2d canvas");
          return [root, ...root.querySelectorAll("*")].flatMap((element) => {
            const { backgroundColor, color } = getComputedStyle(element);
            return [backgroundColor, color].map((colour) => {
              canvas.clearRect(0, 0, 1, 1);
              canvas.fillStyle = colour;
              canvas.fillRect(0, 0, 1, 1);
              const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
              return a > 128 && Math.max(r, g, b) - Math.min(r, g, b) > 40;
            });
          });
        });
      const hasAHue = async (at: number) => (await coloursOf(at)).includes(true);

      await parts[0].evaluate((node) => node.scrollIntoView({ block: "center" }));
      expect([await hasAHue(0), await hasAHue(1)]).toEqual([true, true]);
      await caption(browser, said[panel], "変える前：color なし。主の色（青）が付く。", still);
      await section.getByRole("button", { name: monochromeSwitch, exact: true }).click();
      await parts[0].evaluate((node) => node.scrollIntoView({ block: "center" }));
      await expect.poll(async () => [await hasAHue(0), await hasAHue(1)]).toEqual([false, false]);
      await caption(
        browser,
        said[panel],
        "変えた後：monochrome。明るい画面では黒、暗い画面では白になる。",
        still,
      );
    });
  }
});
