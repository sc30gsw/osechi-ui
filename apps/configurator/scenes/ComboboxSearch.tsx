import { Button, Combobox, type ComboboxSearchProps, createCombobox } from "@osechi/core";

export function Demo(props: ComboboxSearchProps) {
  const combobox = createCombobox({ defaultOpened: true });
  return (
    <Combobox store={combobox}>
      <Combobox.Target targetType="button">
        <Button aria-label="Fruit" onClick={() => combobox.toggleDropdown()}>
          Fruit
        </Button>
      </Combobox.Target>
      <Combobox.Dropdown>
        <Combobox.Search {...props} />
        <Combobox.Options aria-label="Fruits">
          <Combobox.Option value="lemon">Lemon</Combobox.Option>
          <Combobox.Option value="yuzu">Yuzu</Combobox.Option>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}
