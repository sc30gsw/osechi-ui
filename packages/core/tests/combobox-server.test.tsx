import { type JSX, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { Combobox, createCombobox, OsechiProvider, TextInput } from "#/dist/index.js";
import { elementsOf } from "#/tests/markup.ts";

const rendered = (view: () => JSX.Element) =>
  renderToString(() => <OsechiProvider>{view()}</OsechiProvider>);

function Opened(props: { readonly target: JSX.Element }) {
  const store = createCombobox({ defaultOpened: true });
  return (
    <Combobox store={store} withinPortal={false}>
      {props.target}
      <Combobox.HiddenInput name="fruit" value={["Lemon", "Yuzu"]} />
      <Combobox.Dropdown>
        <Combobox.Options>
          <Combobox.Group label="Citrus">
            <Combobox.Option value="Yuzu" active>
              Yuzu
            </Combobox.Option>
          </Combobox.Group>
        </Combobox.Options>
      </Combobox.Dropdown>
    </Combobox>
  );
}

const all = (html: string) =>
  elementsOf(html).map(({ tag, attributes }): Readonly<Record<string, unknown>> => ({
    tag,
    ...Object.fromEntries(attributes),
  }));

test("the server writes the props a function child of Combobox.Target is given", () => {
  const html = rendered(() => (
    <Opened
      target={
        <Combobox.Target targetType="button" withExpandedAttribute>
          {(target) => <button {...target}>Pick</button>}
        </Combobox.Target>
      }
    />
  ));
  expect(all(html).find(({ tag }) => tag === "button")).toMatchObject({
    "aria-haspopup": "listbox",
    "aria-expanded": "false",
    autocomplete: "off",
  });
});

test("the server writes them on the field of an input component in Combobox.Target", () => {
  const html = rendered(() => (
    <Opened
      target={
        <Combobox.Target>
          <TextInput label="Fruit" />
        </Combobox.Target>
      }
    />
  ));
  const withPopup = all(html).filter((element) => "aria-haspopup" in element);
  expect(withPopup.map(({ tag }) => tag)).toEqual(["input"]);
});

test("the server writes an open list in place, with its roles, its group's name and its hidden field", () => {
  const html = rendered(() => (
    <Opened
      target={
        <Combobox.Target>
          <input class="mine" />
        </Combobox.Target>
      }
    />
  ));
  const written = all(html);
  const withRole = (role: string) => written.find((element) => element.role === role);
  expect(withRole("listbox")).toHaveProperty("id");
  const group = withRole("group");
  expect(written.some(({ id }) => id !== undefined && id === group?.["aria-labelledby"])).toBe(
    true,
  );
  expect(withRole("option")).toHaveProperty("data-combobox-active");
  expect(written.find(({ type }) => type === "hidden")).toMatchObject({
    name: "fruit",
    value: "Lemon,Yuzu",
  });
  expect(written.find((element) => element.class === "mine")).not.toHaveProperty("aria-controls");
});
