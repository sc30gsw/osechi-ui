import { expect, test } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { mountsOfEachTest } from "#/tests/support/each-test.ts";
import { preview } from "#/tests/support/mount.tsx";

const { mount } = mountsOfEachTest();

test.for(["horizontal", "vertical"])(
  "the preview of a %s Progress has room for the bar it draws",
  (orientation) => {
    const host = mount("Progress", undefined, undefined, { orientation });
    const bar = page
      .elementLocator(preview(host))
      .getByRole("progressbar")
      .element()
      .getBoundingClientRect();
    expect(bar.width).toBeGreaterThan(0);
    expect(bar.height).toBeGreaterThan(0);
  },
);

test.for(["horizontal", "vertical"])(
  "the preview of a %s Progress.Root gives each section its share of the track",
  async (orientation) => {
    const host = mount("ProgressRoot", undefined, undefined, { orientation });
    const sections = page.elementLocator(preview(host)).getByRole("progressbar");
    const along = orientation === "vertical" ? "height" : "width";
    const shares = () =>
      sections.elements().map((section) => {
        const track = section.parentElement?.getBoundingClientRect()[along] ?? 0;
        return Math.round((section.getBoundingClientRect()[along] / track) * 100);
      });
    await expect.poll(shares).toEqual([35, 25]);
  },
);
