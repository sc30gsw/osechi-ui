import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { mounted, pageOf } from "#/tests/touch-page.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { AlphaSlider, HueSlider } = library;

beforeAll(linkLibraryStylesheets);

test("on a touch screen, two thin colour sliders on one another each take a press over at least 44 pixels of height", async () => {
  const host = mounted(() => (
    <>
      <HueSlider aria-label="Hue" value={120} look="thin" size="xs" />
      <AlphaSlider aria-label="Opacity" value={0.5} color="red" look="thin" size="xs" />
    </>
  ));
  for (const slider of ["[data-hue]", "[data-alpha]"]) {
    const { height } = await commands.pressAreaOnATouchScreen(pageOf(host.innerHTML), slider);

    expect(height, slider).toBeGreaterThanOrEqual(44);
  }
});
