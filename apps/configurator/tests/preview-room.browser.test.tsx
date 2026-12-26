import { afterEach, beforeAll, expect, test } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { type Mounted, mountConfigurator } from "#/tests/support/mount.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const mounted: Mounted[] = [];

beforeAll(linkLibraryStylesheets);

afterEach(() => {
  for (const { dispose } of mounted.splice(0)) dispose();
});

test.for(["horizontal", "vertical"])(
  "the preview of a %s Progress has room for the bar it draws",
  (orientation) => {
    const made = mountConfigurator("Progress", undefined, undefined, { orientation });
    mounted.push(made);
    const bar = page
      .elementLocator(made.host)
      .getByRole("group", { name: "Preview", exact: true })
      .getByRole("progressbar")
      .element()
      .getBoundingClientRect();
    expect(bar.width).toBeGreaterThan(0);
    expect(bar.height).toBeGreaterThan(0);
  },
);
