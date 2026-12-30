import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Menu } = library;

export const menuTouch: TouchCases = {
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
