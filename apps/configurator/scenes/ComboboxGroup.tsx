import { Combobox, type ComboboxGroupProps, createCombobox, TextInput } from "@osechi/core";

export function Demo(props: ComboboxGroupProps) {
  const combobox = createCombobox({ defaultOpened: true });
  return (
    <Combobox store={combobox}>
      <Combobox.Target>
        <TextInput label="Fruit" onFocus={() => combobox.openDropdown()} />
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Fruits">
          <Combobox.Group {...props}>
            <Combobox.Option value="lemon">Lemon</Combobox.Option>
            <Combobox.Option value="yuzu">Yuzu</Combobox.Option>
          </Combobox.Group>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
