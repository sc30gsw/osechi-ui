import { Combobox, type ComboboxDropdownProps, createCombobox, TextInput } from "@osechi/core";

export function Demo(props: ComboboxDropdownProps) {
  const combobox = createCombobox({ defaultOpened: true });
  return (
    <Combobox store={combobox}>
      <Combobox.Target>
        <TextInput label="Fruit" onFocus={() => combobox.openDropdown()} />
      </Combobox.Target>
      <Combobox.Dropdown {...props}>
        <Combobox.Options aria-label="Fruits">
          <Combobox.Option value="lemon">Lemon</Combobox.Option>
          <Combobox.Option value="yuzu">Yuzu</Combobox.Option>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
