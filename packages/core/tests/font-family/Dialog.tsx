import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Dialog } = library;

const reads = {
  Dialog: [["root", theApps, byTestId("Dialog")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const dialogFontFamily: FontFamilySection = {
  markup: () => (
    <Dialog opened transitionProps={{ duration: 0 }} withinPortal={false} data-testid="Dialog">
      Dialog
    </Dialog>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
