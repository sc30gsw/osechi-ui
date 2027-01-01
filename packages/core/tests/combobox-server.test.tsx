import { type JSX, renderToStream, renderToString } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import { expect, test } from "vite-plus/test";
import { Combobox, createCombobox, Input, OsechiProvider, TextInput } from "#/dist/index.js";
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
        <Combobox.Target targetType="button">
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

test("Combobox.HiddenInput joins a list with valuesDivider, and keeps its own props off the element", () => {
  const html = rendered(() => (
    <Combobox.HiddenInput name="fruit" value={["Lemon", "Yuzu"]} valuesDivider=";" />
  ));
  const input = all(html).find(({ tag }) => tag === "input");
  expect(input).toMatchObject({ type: "hidden", name: "fruit", value: "Lemon;Yuzu" });
  expect(input).not.toHaveProperty("valuesDivider");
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
  expect(withPopup[0]).toMatchObject({ role: "combobox", "aria-autocomplete": "list" });
});

test("the server writes them on a field that waits for one of its own props", async () => {
  const fields = {
    "a bare field": (isDisabled: () => boolean) => <Input disabled={isDisabled()} />,
    "a labelled field": (isDisabled: () => boolean) => (
      <TextInput label="Fruit" disabled={isDisabled()} />
    ),
  };
  function Waits(props: { readonly field: (isDisabled: () => boolean) => JSX.Element }) {
    const isDisabled = createMemo(() => Promise.resolve(true));
    return (
      <Loading fallback="...">
        <Opened target={<Combobox.Target id="fruit">{props.field(isDisabled)}</Combobox.Target>} />
      </Loading>
    );
  }
  for (const [name, field] of Object.entries(fields)) {
    const html = await renderToStream(() => (
      <OsechiProvider>
        <Waits field={field} />
      </OsechiProvider>
    ));
    expect(
      all(html).find(({ tag, type }) => tag === "input" && type !== "hidden"),
      name,
    ).toMatchObject({ id: "fruit", "aria-haspopup": "listbox", autocomplete: "off" });
  }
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

const targets = {
  "Combobox.Target": Combobox.Target,
  "Combobox.EventsTarget": Combobox.EventsTarget,
  "Combobox.DropdownTarget": Combobox.DropdownTarget,
};

test.each(Object.entries(targets))(
  "%s names itself when it is outside a Combobox and when it is given text",
  (name, Target) => {
    expect(() =>
      renderToString(() => <Target>{() => <button type="button">A</button>}</Target>),
    ).toThrow(name);
    expect(() =>
      renderToString(() => (
        <Combobox>
          <Target>{"text" as never}</Target>
        </Combobox>
      )),
    ).toThrow(`${name} takes one element`);
  },
);
