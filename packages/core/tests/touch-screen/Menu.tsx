import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Menu } = library;

export const menuTouch: TouchCases = {
  "Menu.CheckboxItem": {
    view: () => (
      <Menu>
        <Menu.CheckboxItem>Lemon</Menu.CheckboxItem>
      </Menu>
    ),
    checksOnly: "look",
    drawn: '[role="menuitemcheckbox"]',
    pressable: '[role="menuitemcheckbox"]',
  },
  "Menu.RadioItem": {
    view: () => (
      <Menu>
        <Menu.RadioItem value="lemon">Lemon</Menu.RadioItem>
      </Menu>
    ),
    checksOnly: "look",
    drawn: '[role="menuitemradio"]',
    pressable: '[role="menuitemradio"]',
  },
  "Menu.Item": {
    view: () => (
      <Menu>
        <Menu.Item>Lemon</Menu.Item>
      </Menu>
    ),
    checksOnly: "look",
    drawn: '[role="menuitem"]',
    pressable: '[role="menuitem"]',
  },
};
