import { Combobox, type ComboboxFooterProps, createCombobox, TextInput } from "@osechi/core";

export function Demo(props: ComboboxFooterProps) {
  const combobox = createCombobox({ defaultOpened: true });
  return (
    <Combobox store={combobox}>
      <Combobox.Target>
        <TextInput label="Fruit" onFocus={() => combobox.openDropdown()} />
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Fruits">
          <Combobox.Option value="lemon">Lemon</Combobox.Option>
          <Combobox.Option value="yuzu">Yuzu</Combobox.Option>
        </Combobox.Options>
        <Combobox.Footer {...props}>Prices change every day</Combobox.Footer>
      </Combobox.Dropdown>
    </Combobox>
  );
}
