import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { StatusIcon } = library;

const reads = {
  StatusIcon: [["root", theApps, byTestId("StatusIcon")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const statusIconFontFamily: FontFamilySection = {
  markup: () => <StatusIcon data-testid="StatusIcon" status="done" label="Upload done" />,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
