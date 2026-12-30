import {
  Combobox,
  type ComboboxDropdownTargetProps,
  createCombobox,
  TextInput,
} from "@osechi/core";

export function Demo(props: ComboboxDropdownTargetProps) {
  const combobox = createCombobox();
  return (
    <Combobox store={combobox}>
      <Combobox.DropdownTarget {...props}>
        <div>
          <Combobox.EventsTarget>
            <TextInput label="Fruit" onFocus={() => combobox.openDropdown()} />
          </Combobox.EventsTarget>
        </div>
      </Combobox.DropdownTarget>
      <Combobox.Dropdown>
        <Combobox.Options aria-label="Fruits">
          <Combobox.Option value="lemon">Lemon</Combobox.Option>
          <Combobox.Option value="yuzu">Yuzu</Combobox.Option>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
