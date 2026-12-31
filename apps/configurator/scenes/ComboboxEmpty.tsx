import { Combobox, type ComboboxEmptyProps, createCombobox, TextInput } from "@osechi/core";

export function Demo(props: ComboboxEmptyProps) {
  const combobox = createCombobox({ defaultOpened: true });
  return (
    <Combobox store={combobox}>
      <Combobox.Target>
        <TextInput label="Fruit" onFocus={() => combobox.openDropdown()} />
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Empty {...props}>No fruit has that name</Combobox.Empty>
      </Combobox.Dropdown>
    </Combobox>
  );
}
