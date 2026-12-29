import { Combobox, type ComboboxTargetProps, createCombobox, TextInput } from "@osechi/core";

export function Demo(props: ComboboxTargetProps) {
  const combobox = createCombobox();
  return (
    <Combobox store={combobox}>
      <Combobox.Target {...props}>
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
