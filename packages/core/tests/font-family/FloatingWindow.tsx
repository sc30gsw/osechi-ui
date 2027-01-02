import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { FloatingWindow } = library;

const reads = {
  FloatingWindow: [["root", theApps, byTestId("FloatingWindow")]],
  FloatingWindowResizeHandle: [["root", theApps, byTestId("FloatingWindow.ResizeHandle")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const floatingWindowFontFamily: FontFamilySection = {
  markup: () => (
    <FloatingWindow withinPortal={false} data-testid="FloatingWindow">
      Window
      <FloatingWindow.ResizeHandle data-testid="FloatingWindow.ResizeHandle">
        Resize
      </FloatingWindow.ResizeHandle>
    </FloatingWindow>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
