import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { ActionBar } = library;

const reads = {
  ActionBar: [["root", theApps, byTestId("ActionBar")]],
  ActionBarCloseButton: [["root", theToken, byTestId("ActionBar.CloseButton")]],
  ActionBarDivider: [["root", theApps, byTestId("ActionBar.Divider")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const actionBarFontFamily: FontFamilySection = {
  markup: () => (
    <ActionBar opened withinPortal={false} data-testid="ActionBar">
      3 selected
      <ActionBar.Divider data-testid="ActionBar.Divider" />
      <ActionBar.CloseButton data-testid="ActionBar.CloseButton" />
    </ActionBar>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
