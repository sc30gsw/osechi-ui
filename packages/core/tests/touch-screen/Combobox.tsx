import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { Combobox } = library;

export const comboboxTouch: TouchCases = {
  "Combobox.Option": {
    view: () => (
      <Combobox>
        <Combobox.Option value="lemon">Lemon</Combobox.Option>
      </Combobox>
    ),
    checksOnly: "look",
    drawn: '[role="option"]',
    pressable: '[role="option"]',
  },
};
