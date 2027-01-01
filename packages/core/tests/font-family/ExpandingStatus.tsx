import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ExpandingStatus } = library;

const reads = {
  ExpandingStatus: [
    ["surface", theToken, inside("ExpandingStatus", ".osechi-ExpandingStatus-surface")],
  ],
  ExpandingStatusTarget: [["root", theToken, byTestId("ExpandingStatus.Target")]],
  ExpandingStatusDetails: [["root", theToken, byTestId("ExpandingStatus.Details")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const expandingStatusFontFamily: FontFamilySection = {
  markup: () => (
    <ExpandingStatus data-testid="ExpandingStatus">
      <ExpandingStatus.Target data-testid="ExpandingStatus.Target">Call</ExpandingStatus.Target>
      <ExpandingStatus.Details data-testid="ExpandingStatus.Details">Desk</ExpandingStatus.Details>
    </ExpandingStatus>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
