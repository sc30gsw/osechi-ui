import { Combobox, type ComboboxProps, createCombobox, TextInput } from "@osechi/core";

export function Demo(props: ComboboxProps) {
  const combobox = createCombobox();
  return (
    <Combobox store={combobox} {...props}>
      <Combobox.Target>
        <TextInput label="Fruit" onFocus={() => combobox.openDropdown()} />
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Fruits">
          <Combobox.Option value="lemon">Lemon</Combobox.Option>
          <Combobox.Option value="yuzu">Yuzu</Combobox.Option>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
