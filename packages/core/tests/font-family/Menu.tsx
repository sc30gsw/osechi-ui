import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Menu } = library;

const reads = {
  MenuCheckboxItem: [["root", theToken, byTestId("Menu.CheckboxItem")]],
  MenuDivider: [["root", theToken, byTestId("Menu.Divider")]],
  MenuDropdown: [["root", theToken, byTestId("Menu.Dropdown")]],
  MenuItem: [["root", theToken, byTestId("Menu.Item")]],
  MenuLabel: [["root", theToken, byTestId("Menu.Label")]],
  MenuRadioItem: [["root", theToken, byTestId("Menu.RadioItem")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const menuFontFamily: FontFamilySection = {
  markup: () => (
    <Menu defaultOpened withinPortal={false} trapFocus={false}>
      <Menu.Target>
        <button type="button">Open</button>
      </Menu.Target>
      <Menu.Dropdown data-testid="Menu.Dropdown">
        <Menu.Label data-testid="Menu.Label">Fruit</Menu.Label>
        <Menu.Item data-testid="Menu.Item">Lemon</Menu.Item>
        <Menu.CheckboxItem data-testid="Menu.CheckboxItem">Ripe</Menu.CheckboxItem>
        <Menu.RadioItem data-testid="Menu.RadioItem" value="sour">
          Sour
        </Menu.RadioItem>
        <Menu.Divider data-testid="Menu.Divider" />
      </Menu.Dropdown>
    </Menu>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
