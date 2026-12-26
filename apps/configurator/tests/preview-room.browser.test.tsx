import { afterEach, beforeAll, beforeEach, expect, test } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import { type Mounted, mountConfigurator } from "#/tests/support/mount.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const mounted: Mounted[] = [];
let gate: SolidDiagnosticsGate;

beforeAll(linkLibraryStylesheets);

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  for (const { dispose } of mounted.splice(0)) dispose();
  expect(gate.finishDescribed()).toEqual([]);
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

test.for(["horizontal", "vertical"])(
  "the preview of a %s Progress.Root gives each section its share of the track",
  async (orientation) => {
    const made = mountConfigurator("ProgressRoot", undefined, undefined, { orientation });
    mounted.push(made);
    const sections = page
      .elementLocator(made.host)
      .getByRole("group", { name: "Preview", exact: true })
      .getByRole("progressbar");
    const along = orientation === "vertical" ? "height" : "width";
    const shares = () =>
      sections.elements().map((section) => {
        const track = section.parentElement?.getBoundingClientRect()[along] ?? 0;
        return Math.round((section.getBoundingClientRect()[along] / track) * 100);
      });
    await expect.poll(shares).toEqual([35, 25]);
  },
);
