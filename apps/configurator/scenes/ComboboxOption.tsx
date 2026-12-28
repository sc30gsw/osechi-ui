import { Combobox, type ComboboxOptionProps, createCombobox, TextInput } from "@osechi/core";

export function Demo(props: ComboboxOptionProps) {
  const combobox = createCombobox({ defaultOpened: true });
  return (
    <Combobox store={combobox}>
      <Combobox.Target>
        <TextInput label="Fruit" onFocus={() => combobox.openDropdown()} />
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Fruits">
          <Combobox.Option {...props}>Lemon</Combobox.Option>
          <Combobox.Option value="yuzu">Yuzu</Combobox.Option>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
