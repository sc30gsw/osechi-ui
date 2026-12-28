import { heldOpen } from "#/spec/combobox-reference.ts";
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

const { Combobox } = library;

const reads = {
  ComboboxChevron: [["root", theApps, byTestId("Combobox.Chevron")]],
  ComboboxClearButton: [["root", theToken, byTestId("Combobox.ClearButton")]],
  ComboboxDropdown: [["root", theToken, byTestId("Combobox.Dropdown")]],
  ComboboxEmpty: [["root", theToken, byTestId("Combobox.Empty")]],
  ComboboxFooter: [["root", theToken, byTestId("Combobox.Footer")]],
  ComboboxGroup: [["root", theToken, byTestId("Combobox.Group")]],
  ComboboxHeader: [["root", theToken, byTestId("Combobox.Header")]],
  ComboboxOption: [["root", theToken, byTestId("Combobox.Option")]],
  ComboboxOptions: [["root", theToken, byTestId("Combobox.Options")]],
  ComboboxSearch: [["input", theToken, byTestId("Combobox.Search")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const comboboxFontFamily: FontFamilySection = {
  markup: () => (
    <Combobox store={heldOpen} withinPortal={false}>
      <Combobox.Target>
        <button type="button">Fruit</button>
      </Combobox.Target>
      <Combobox.Chevron data-testid="Combobox.Chevron" />
      <Combobox.ClearButton data-testid="Combobox.ClearButton" onClear={() => {}} />
      <Combobox.Dropdown data-testid="Combobox.Dropdown">
        <Combobox.Header data-testid="Combobox.Header">Header</Combobox.Header>
        <Combobox.Search data-testid="Combobox.Search" aria-label="Search" />
        <Combobox.Options data-testid="Combobox.Options" aria-label="Fruit">
          <Combobox.Empty data-testid="Combobox.Empty">Nothing</Combobox.Empty>
          <Combobox.Group data-testid="Combobox.Group" label="Citrus">
            <Combobox.Option data-testid="Combobox.Option" value="yuzu">
              Yuzu
            </Combobox.Option>
          </Combobox.Group>
        </Combobox.Options>
        <Combobox.Footer data-testid="Combobox.Footer">Footer</Combobox.Footer>
      </Combobox.Dropdown>
    </Combobox>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
