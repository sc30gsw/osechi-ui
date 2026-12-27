import { describe } from "@e2e-dev/web";
import { breakpointWidths } from "../../../packages/core/src/style-prop-table.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { expectTheBoxCascade } from "#/tests/support/box-cascade-e2e.ts";

const test = base.extend(showsOnly("../src/sections/BoxSection.tsx"));

const pixelsPerMediaQueryEm = 16;
const mdBreakpointInPixels = Number.parseFloat(breakpointWidths.md) * pixelsPerMediaQueryEm;
const viewportHeight = 800;

const viewports: [label: string, width: number, fromMd: boolean][] = [
  ["one pixel below the md breakpoint", mdBreakpointInPixels - 1, false],
  ["at the md breakpoint", mdBreakpointInPixels, true],
];

describe("a Box", { tags: ["ported"] }, () => {
  for (const [label, width, fromMd] of viewports) {
    test(
      `${label} with scripts on, ranks component default < style prop < consumer class < consumer style, lets a longhand beat its shorthand, inherits nothing, and switches at md`,
      {
        tags: ["rule:component-takes-style-prop"],
      },
      async ({ browser, expected, screen, styleOf }) => {
        await browser.setViewport({ width, height: viewportHeight });

        await expectTheBoxCascade({ expected, fromMd, screen, styleOf });
      },
    );
  }
});
