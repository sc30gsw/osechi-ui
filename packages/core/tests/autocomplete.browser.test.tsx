import { createRoot, createSignal, flush } from "solid-js";
import { beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import type { AutocompleteStore } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { found, optionFieldPage, write } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Autocomplete, createAutocomplete } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const fruit = ["Apple", "Banana", "Cherry"];

test("a press on an option writes its label in the field, tells its value and then its label, and closes the list", async () => {
  const told: unknown[] = [];
  const page = optionFieldPage(() => (
    <Autocomplete
      data={[
        { value: 1, label: "Apple" },
        { value: 2, label: "Banana" },
      ]}
      onOptionSubmit={(value) => told.push(["submit", value])}
      onChange={(text) => told.push(["change", text])}
    />
  ));
  await userEvent.click(page.field());
  expect(page.isOpen()).toBe(true);
  await userEvent.click(page.option("Banana"));
  expect(told).toEqual([
    ["submit", 2],
    ["change", "Banana"],
  ]);
  expect(page.field().value).toBe("Banana");
  expect(page.isOpen()).toBe(false);
  expect(document.activeElement).toBe(page.field());
});

test("a text that no option has stays in the field and in the form, and shows no list", async () => {
  const page = optionFieldPage(() => (
    <form>
      <Autocomplete name="fruit" data={fruit} />
    </form>
  ));
  await userEvent.type(page.field(), "an");
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
  await userEvent.type(page.field(), "ise");
  await atRest();
  expect(page.options()).toEqual([]);
  page.field().blur();
  await atRest();
  expect(page.field().value).toBe("anise");
  expect(new FormData(found(page.host.querySelector("form"))).get("fruit")).toBe("anise");
});

test("the keys select an option that Enter writes, and Enter with none selected writes nothing", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => <Autocomplete data={fruit} onChange={onChange} />);
  await userEvent.click(page.field());
  await userEvent.keyboard("{Enter}");
  expect(onChange).not.toHaveBeenCalled();
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  await atRest();
  expect(onChange.mock.calls).toEqual([["Banana"]]);
  expect(page.field().value).toBe("Banana");
});

test("typing leaves no option selected, so that Enter does not take one of the old list", async () => {
  const page = optionFieldPage(() => <Autocomplete data={fruit} />);
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}");
  expect(page.selected()).toBe("Apple");
  await userEvent.type(page.field(), "e");
  await atRest();
  expect(page.selected()).toBeUndefined();
  await userEvent.keyboard("{Enter}");
  await atRest();
  expect(page.field().value).toBe("e");
});

test("an app that keeps the text decides what is typed, chosen and cleared", async () => {
  const [value, setValue] = createSignal("App");
  const onChange = vi.fn();
  const page = optionFieldPage(() => (
    <Autocomplete clearable value={value()} data={fruit} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.option("Apple"));
  await write(page.field(), "Ban");
  await userEvent.click(found(page.host.querySelector("button")));
  await atRest();
  expect(onChange.mock.calls).toEqual([["Apple"], ["Ban"], [""]]);
  expect(page.field().value).toBe("App");
  setValue("Che");
  flush();
  await atRest();
  expect(page.field().value).toBe("Che");
});

test("the clear button empties the field and is there only while there is a text", async () => {
  const onClear = vi.fn();
  const page = optionFieldPage(() => <Autocomplete clearable data={fruit} onClear={onClear} />);
  const button = () => page.host.querySelector("button");
  expect(button()).toBeNull();
  await userEvent.type(page.field(), "x");
  await atRest();
  await userEvent.click(found(button()));
  await atRest();
  expect([page.field().value, button()]).toEqual(["", null]);
  expect(onClear).toHaveBeenCalledOnce();
});

test("a read-only and a disabled field open nothing and take no text from outside", async () => {
  const onChange = vi.fn();
  for (const given of [{ readOnly: true }, { disabled: true }]) {
    const page = optionFieldPage(() => (
      <Autocomplete {...given} clearable defaultValue="Apple" data={fruit} onChange={onChange} />
    ));
    page.field().focus();
    page.field().click();
    await atRest();
    await write(page.field(), "Banana");
    expect([page.isOpen(), page.host.querySelector("button")]).toEqual([false, null]);
  }
  expect(onChange).not.toHaveBeenCalled();
});

test("options that arrive late are shown for the text that was typed before them", async () => {
  const [data, setData] = createSignal<readonly string[]>([]);
  const page = optionFieldPage(() => <Autocomplete data={data()} />);
  await userEvent.type(page.field(), "ch");
  await atRest();
  expect(page.options()).toEqual([]);
  setData(fruit);
  flush();
  await atRest();
  expect(page.labels()).toEqual(["Cherry"]);
  expect(page.field().value).toBe("ch");
});

test("a store reads and writes the text, in place of the props", async () => {
  const ignored = vi.fn();
  const onChange = vi.fn();
  const made: { store?: AutocompleteStore } = {};
  const page = optionFieldPage(() => {
    const store = createAutocomplete({ defaultValue: "Ap", onChange });
    made.store = store;
    return <Autocomplete store={store} data={fruit} value="Cherry" onChange={ignored} />;
  });
  const store = found(made.store);
  expect([page.field().value, store.value()]).toEqual(["Ap", "Ap"]);
  store.setValue("Ban");
  expect(store.getValue()).toBe("Ban");
  flush();
  await atRest();
  expect(page.field().value).toBe("Ban");
  store.openDropdown();
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
  expect(onChange.mock.calls).toEqual([["Ban"]]);
  expect(ignored).not.toHaveBeenCalled();
});

test("a press on an option that only the filter made writes its label", async () => {
  const page = optionFieldPage(() => (
    <Autocomplete
      data={[]}
      filter={({ search }) => [{ value: `${search}@example.com`, label: `${search}@example.com` }]}
    />
  ));
  await userEvent.type(page.field(), "ume");
  await atRest();
  await userEvent.click(page.option("ume@example.com"));
  expect(page.field().value).toBe("ume@example.com");
});

test("a text that the browser writes in a field without the focus opens no list", async () => {
  const page = optionFieldPage(() => <Autocomplete data={fruit} />);
  await write(page.field(), "Ban");
  expect([page.field().value, page.isOpen()]).toEqual(["Ban", false]);
});

test("the first option stays selected when the app refuses an edit, and when an edit leaves the same text", async () => {
  const [value, setValue] = createSignal("");
  const page = optionFieldPage(() => (
    <Autocomplete
      selectFirstOptionOnChange
      data={fruit}
      value={value()}
      onChange={(text) => setValue(text.trim())}
    />
  ));
  await userEvent.type(page.field(), "Ch");
  await atRest();
  expect(page.selected()).toBe("Cherry");
  await userEvent.type(page.field(), " ");
  await atRest();
  expect([page.field().value, page.selected()]).toEqual(["Ch", "Cherry"]);
  await write(page.field(), "Ch");
  expect(page.selected()).toBe("Cherry");
});

test.each([
  { selectsFirst: false, keys: "{ArrowDown}{ArrowDown}" },
  { selectsFirst: true, keys: "{ArrowDown}" },
])(
  "an edit that leaves the same text keeps the option that the keys selected, with selectFirstOptionOnChange $selectsFirst",
  async ({ selectsFirst, keys }) => {
    const page = optionFieldPage(() => (
      <Autocomplete selectFirstOptionOnChange={selectsFirst} data={fruit} />
    ));
    await userEvent.type(page.field(), "a");
    await atRest();
    await userEvent.keyboard(keys);
    await atRest();
    expect(page.selected()).toBe("Banana");
    await write(page.field(), "a");
    expect(page.selected()).toBe("Banana");
  },
);

test("a chosen option is written also when hearing of it changes the options", async () => {
  const [data, setData] = createSignal<readonly string[]>(fruit);
  const page = optionFieldPage(() => (
    <Autocomplete
      data={data()}
      onOptionSubmit={() => {
        setData([]);
        flush();
      }}
    />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.option("Cherry"));
  await atRest();
  expect(page.field().value).toBe("Cherry");
});

test("a store calls onChange only for another text, also while the app keeps the text", () => {
  const onChange = vi.fn();
  const store = createRoot((dispose) => {
    onTestFinished(dispose);
    return createAutocomplete({ value: () => "Tokyo", onChange });
  });
  store.setValue("Tokyo");
  expect(onChange).not.toHaveBeenCalled();
  store.setValue("Osaka");
  expect(onChange.mock.calls).toEqual([["Osaka"]]);
});

test("a reset of the form leaves the text in the field", async () => {
  const page = optionFieldPage(() => (
    <form>
      <Autocomplete name="fruit" data={fruit} />
    </form>
  ));
  await userEvent.type(page.field(), "Ban");
  const form = found(page.host.querySelector("form"));
  form.reset();
  await atRest();
  expect([page.field().value, new FormData(form).get("fruit")]).toEqual(["Ban", "Ban"]);
});

test("typing opens the list of a field that openOnFocus={false} left closed, and tells that a key did", async () => {
  const opened = vi.fn();
  const page = optionFieldPage(() => (
    <Autocomplete data={fruit} openOnFocus={false} onDropdownOpen={opened} />
  ));
  page.field().focus();
  expect(page.isOpen(), "focused").toBe(false);
  await userEvent.keyboard("a");
  expect(page.isOpen(), "typed").toBe(true);
  expect(opened.mock.calls).toEqual([["keyboard"]]);
});
