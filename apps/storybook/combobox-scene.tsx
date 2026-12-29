import type { JSX } from "@solidjs/web";
import { Combobox, createCombobox, InputBase } from "@osechi/core";
import { screen } from "storybook/test";
import { drawnIn } from "#/popover-plays.ts";

const fruits = () => (
  <>
    <Combobox.Option value="Lemon">Lemon</Combobox.Option>
    <Combobox.Option value="Yuzu">Yuzu</Combobox.Option>
  </>
);

type Scene = {
  readonly target?: JSX.Element;
  readonly before?: JSX.Element;
  readonly options?: JSX.Element;
  readonly after?: JSX.Element;
  readonly closed?: boolean;
  readonly whole?: JSX.Element;
};

export function ComboboxScene(props: Scene) {
  const combobox = createCombobox({ defaultOpened: !props.closed });
  return (
    <div style={{ "padding-bottom": "16rem" }}>
      <Combobox store={combobox} withinPortal={false}>
        {props.target ?? (
          <Combobox.Target>
            <InputBase aria-label="Fruit" w={240} />
          </Combobox.Target>
        )}
        {props.whole ?? (
          <Combobox.Dropdown data-testid="dropdown">
            {props.before}
            {props.options ?? <Combobox.Options aria-label="Fruits">{fruits()}</Combobox.Options>}
            {props.after}
          </Combobox.Dropdown>
        )}
      </Combobox>
    </div>
  );
}

export async function shownDropdown(): Promise<HTMLElement> {
  const found = await screen.findByTestId("dropdown");
  await drawnIn(found);
  return found;
}
