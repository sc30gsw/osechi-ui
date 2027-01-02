import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { HoverCard } = library;

const reads = {
  HoverCardDropdown: [["root", theApps, byTestId("HoverCard.Dropdown")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const hoverCardFontFamily: FontFamilySection = {
  markup: () => (
    <HoverCard initiallyOpened withinPortal={false}>
      <HoverCard.Target>
        <button type="button">Open</button>
      </HoverCard.Target>
      <HoverCard.Dropdown data-testid="HoverCard.Dropdown">Content</HoverCard.Dropdown>
    </HoverCard>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
