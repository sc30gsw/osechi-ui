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

const { Menu, Menubar } = library;

const reads = {
  Menubar: [["root", theApps, byTestId("Menubar")]],
  MenubarDropdown: [["root", theToken, byTestId("Menubar.Dropdown")]],
  MenubarTarget: [["root", theToken, byTestId("Menubar.Target")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const menubarFontFamily: FontFamilySection = {
  markup: () => (
    <Menubar defaultOpenIndex={0} data-testid="Menubar">
      <Menubar.Menu withinPortal={false}>
        <Menubar.Target data-testid="Menubar.Target">File</Menubar.Target>
        <Menubar.Dropdown data-testid="Menubar.Dropdown">
          <Menu.Item>New</Menu.Item>
        </Menubar.Dropdown>
      </Menubar.Menu>
    </Menubar>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
