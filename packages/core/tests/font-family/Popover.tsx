import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Popover, PopoverScrollArea } = library;

const reads = {
  PopoverDropdown: [["root", theApps, byTestId("Popover.Dropdown")]],
  PopoverScrollArea: [["root", theApps, byTestId("PopoverScrollArea")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const popoverFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Popover opened withinPortal={false} trapFocus={false}>
        <Popover.Target>
          <button type="button">Open</button>
        </Popover.Target>
        <Popover.Dropdown data-testid="Popover.Dropdown">Content</Popover.Dropdown>
      </Popover>
      <PopoverScrollArea data-testid="PopoverScrollArea">Content</PopoverScrollArea>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
