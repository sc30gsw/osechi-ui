import { beforeAll, expect, test } from "vite-plus/test";
import { commands } from "vite-plus/test/browser";
import { library } from "#/tests/font-family.ts";
import { mounted, pageOf } from "#/tests/touch-page.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Slider } = library;

beforeAll(linkLibraryStylesheets);

test.for(["xs", "md", "xl"] as const)(
  "on a touch screen, a thin Slider of size %s takes a press over at least 44 pixels of height",
  async (size) => {
    const host = mounted(() => <Slider aria-label="Volume" look="thin" size={size} />);
    const { height } = await commands.pressAreaOnATouchScreen(
      pageOf(host.innerHTML),
      ".osechi-Slider-trackContainer",
    );

    expect(height).toBeGreaterThanOrEqual(44);
  },
);
