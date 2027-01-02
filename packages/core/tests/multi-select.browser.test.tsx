import { createSignal, flush } from "solid-js";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { found, optionFieldPage, write } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { createMultiSelect, MultiSelect } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const fruit = ["Apple", "Banana", "Cherry"];

const pills = (host: ParentNode = document) =>
  [...host.querySelectorAll<HTMLElement>(".osechi-MultiSelect-pill")].map((pill) =>
    (pill.textContent ?? "").trim(),
  );

const box = () => found(document.querySelector<HTMLElement>(".osechi-MultiSelect-input"));

const removeButton = (label: string) =>
  found(document.querySelector<HTMLElement>(`button[aria-label="Remove ${label}"]`));

test("each press on an option adds its value or takes it out, and the dropdown stays open", async () => {
  const onChange = vi.fn();
  const onRemove = vi.fn();
  const page = optionFieldPage(() => (
    <MultiSelect name="fruit" data={fruit} onChange={onChange} onRemove={onRemove} />
  ));
  await userEvent.click(box());
  await atRest();
  await userEvent.click(page.option("Banana"));
  await userEvent.click(page.option("Apple"));
  expect([pills(), page.hidden().value, page.isOpen()]).toEqual([
    ["Banana", "Apple"],
    "Banana,Apple",
    true,
  ]);
  await userEvent.click(page.option("Banana"));
  expect(pills()).toEqual(["Apple"]);
  expect(onChange.mock.calls).toEqual([[["Banana"]], [["Banana", "Apple"]], [["Apple"]]]);
  expect(onRemove.mock.calls).toEqual([["Banana"]]);
});

test("values the app holds stay until the app takes the choice", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => (
    <MultiSelect value={["Apple"]} data={fruit} onChange={onChange} searchable />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.option("Banana"));
  await userEvent.click(removeButton("Apple"));
  await atRest();
  expect(onChange.mock.calls).toEqual([[["Apple", "Banana"]], [[]]]);
  expect([pills(), page.hidden().value]).toEqual([["Apple"], "Apple"]);
});

test("Backspace in an empty field takes out the last value whose option is enabled", async () => {
  const page = optionFieldPage(() => (
    <MultiSelect
      searchable
      defaultValue={["Apple", "Banana", "Cherry"]}
      data={["Apple", "Banana", { value: "Cherry", label: "Cherry", disabled: true }]}
    />
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("x{Backspace}");
  expect(pills()).toEqual(fruit);
  await userEvent.keyboard("{Backspace}");
  expect(pills()).toEqual(["Apple", "Cherry"]);
  await userEvent.keyboard("{Backspace}{Backspace}");
  expect(pills()).toEqual(["Cherry"]);
});

test("over maxValues the options left are disabled, and a press on one tells the app", async () => {
  const onMaxValues = vi.fn();
  const page = optionFieldPage(() => (
    <MultiSelect defaultValue={["Apple"]} data={fruit} maxValues={1} onMaxValues={onMaxValues} />
  ));
  await userEvent.click(box());
  await atRest();
  expect(page.option("Banana").getAttribute("aria-disabled")).toBe("true");
  await userEvent.click(page.option("Banana"), { force: true });
  await userEvent.click(page.option("Banana"), { button: "right", force: true });
  expect([pills(), onMaxValues.mock.calls.length]).toEqual([["Apple"], 1]);
  await userEvent.click(page.option("Apple"));
  await userEvent.click(page.option("Banana"));
  expect([pills(), onMaxValues.mock.calls.length]).toEqual([["Banana"], 1]);
});

test("renderOption is told which options are disabled over maxValues, with their labels", async () => {
  const page = optionFieldPage(() => (
    <MultiSelect
      defaultValue={["Apple"]}
      data={fruit}
      maxValues={1}
      renderOption={({ option }) => `${option.label} ${option.disabled ? "off" : "on"}`}
    />
  ));
  await userEvent.click(box());
  await atRest();
  expect([...document.querySelectorAll("[role=option]")].map((each) => each.textContent)).toEqual([
    "Apple on",
    "Banana off",
    "Cherry off",
  ]);
  expect(page.isOpen()).toBe(true);
});

test("typing keeps the options whose label has the text, and a choice or leaving empties it", async () => {
  const onSearchChange = vi.fn();
  const [clears, setClears] = createSignal(true);
  const page = optionFieldPage(() => (
    <MultiSelect
      searchable
      data={fruit}
      onSearchChange={onSearchChange}
      clearSearchOnChange={clears()}
    />
  ));
  await userEvent.click(page.field());
  await userEvent.type(page.field(), "an");
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
  await userEvent.click(page.option("Banana"));
  expect([page.field().value, pills()]).toEqual(["", ["Banana"]]);
  setClears(false);
  await userEvent.type(page.field(), "ch");
  await userEvent.click(page.option("Cherry"));
  expect([page.field().value, pills()]).toEqual(["ch", ["Banana", "Cherry"]]);
  page.field().blur();
  await atRest();
  expect([page.field().value, page.isOpen()]).toEqual(["", false]);
  expect(onSearchChange.mock.calls.flat()).toEqual(["a", "an", "", "c", "ch", ""]);
});

test("the clear button takes out every value and the text", async () => {
  const onClear = vi.fn();
  const page = optionFieldPage(() => (
    <MultiSelect
      searchable
      clearable
      defaultValue={["Apple", "Banana"]}
      data={fruit}
      onClear={onClear}
      clearButtonProps={{ "aria-label": "Clear" }}
    />
  ));
  const clear = () => document.querySelector<HTMLElement>('button[aria-label="Clear"]');
  await userEvent.type(page.field(), "x");
  await userEvent.click(found(clear()));
  await atRest();
  expect([pills(), page.field().value, onClear.mock.calls.length, clear()]).toEqual([
    [],
    "",
    1,
    null,
  ]);
});

test("a pill stands for the values over maxDisplayedValues", async () => {
  const [content, setContent] = createSignal<false | ((hidden: number) => string) | undefined>();
  optionFieldPage(() => (
    <MultiSelect
      defaultValue={fruit}
      data={fruit}
      maxDisplayedValues={1}
      maxDisplayedValuesContent={content()}
    />
  ));
  expect(pills()).toEqual(["Apple", "+2 more"]);
  setContent(() => (hidden: number) => `${hidden} left`);
  await atRest();
  expect(pills()).toEqual(["Apple", "2 left"]);
  setContent(false);
  await atRest();
  expect(pills()).toEqual(["Apple", "+2 more"]);
});

test("hidePickedOptions leaves the chosen options out of the dropdown", async () => {
  const page = optionFieldPage(() => (
    <MultiSelect hidePickedOptions defaultValue={["Apple"]} data={fruit} />
  ));
  await userEvent.click(box());
  await atRest();
  expect(page.labels()).toEqual(["Banana", "Cherry"]);
  await userEvent.click(page.option("Cherry"));
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
});

test("Alt and an arrow key move a pill, and the arrow keys go between the pills and the field", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => (
    <MultiSelect
      searchable
      withPillsReorder
      defaultValue={fruit}
      data={fruit}
      onChange={onChange}
    />
  ));
  const focused = () => (document.activeElement?.textContent ?? "").trim();
  await userEvent.click(page.field());
  await userEvent.keyboard("{Escape}{ArrowLeft}");
  expect(focused()).toBe("Cherry");
  await userEvent.keyboard("{Alt>}{ArrowLeft}{/Alt}");
  await atRest();
  expect([pills(), focused()]).toEqual([["Apple", "Cherry", "Banana"], "Cherry"]);
  await userEvent.keyboard("{ArrowRight}");
  expect(focused()).toBe("Banana");
  await userEvent.keyboard("{ArrowRight}");
  expect(document.activeElement).toBe(page.field());
  expect(onChange.mock.calls).toEqual([[["Apple", "Cherry", "Banana"]]]);
});

test("a pill dragged onto another takes the place on the side of the pointer", async () => {
  optionFieldPage(() => <MultiSelect withPillsReorder defaultValue={fruit} data={fruit} />);
  const all = [...document.querySelectorAll<HTMLElement>(".osechi-MultiSelect-pill")];
  await userEvent.dragAndDrop(found(all[0]), found(all[2]), {
    targetPosition: { x: found(all[2]).offsetWidth - 2, y: 8 },
  });
  await atRest();
  expect(pills()).toEqual(["Banana", "Cherry", "Apple"]);
});

test("a text written from outside adds the option of that label once", async () => {
  const page = optionFieldPage(() => <MultiSelect data={fruit} defaultValue={["Apple"]} />);
  await write(page.field(), "Banana");
  await atRest();
  await write(page.field(), "Banana");
  await atRest();
  expect([pills(), page.field().value]).toEqual([["Apple", "Banana"], ""]);
});

test("a read-only and a disabled field open nothing and keep their values", async () => {
  const [state, setState] = createSignal<"readOnly" | "disabled">("readOnly");
  const page = optionFieldPage(() => (
    <MultiSelect
      searchable
      clearable
      defaultValue={["Apple"]}
      data={fruit}
      readOnly={state() === "readOnly"}
      disabled={state() === "disabled"}
    />
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{Backspace}{ArrowDown}");
  expect([pills(), page.isOpen(), page.host.querySelectorAll("button").length]).toEqual([
    ["Apple"],
    false,
    0,
  ]);
  setState("disabled");
  await atRest();
  expect([page.field().disabled, pills()]).toEqual([true, ["Apple"]]);
});

test("a store keeps the values, the text and the dropdown, in place of the props", async () => {
  const onChange = vi.fn();
  const store = createMultiSelect({ defaultValue: ["Apple"], onChange });
  const page = optionFieldPage(() => (
    <MultiSelect searchable store={store} value={["Cherry"]} data={fruit} />
  ));
  expect(pills()).toEqual(["Apple"]);
  store.setValue(["Banana", "Kiwi"], [{ value: "Kiwi", label: "Kiwi fruit" }]);
  store.setSearch("c");
  store.openDropdown();
  await atRest();
  expect([pills(), page.field().value, page.labels()]).toEqual([
    ["Banana", "Kiwi fruit"],
    "c",
    ["Cherry"],
  ]);
  expect(store.getValueOptions().map(({ label }) => label)).toEqual(["Banana", "Kiwi fruit"]);
  expect(onChange.mock.calls).toEqual([[["Banana", "Kiwi"]]]);
});

const focusedText = () => (document.activeElement?.textContent ?? "").trim();

test("from right to left, the arrow key towards the pills goes to them", async () => {
  const page = optionFieldPage(() => (
    <div dir="rtl">
      <MultiSelect searchable withPillsReorder defaultValue={fruit} data={fruit} />
    </div>
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{Escape}{ArrowLeft}");
  expect(document.activeElement).toBe(page.field());
  await userEvent.keyboard("{ArrowRight}");
  expect(focusedText()).toBe("Cherry");
  await userEvent.keyboard("{ArrowLeft}");
  expect(document.activeElement).toBe(page.field());
});

test("the arrow keys keep the focus in a field with text, so that its text stays", async () => {
  const page = optionFieldPage(() => (
    <MultiSelect searchable withPillsReorder defaultValue={["Apple"]} data={fruit} />
  ));
  await userEvent.type(page.field(), "b");
  await userEvent.keyboard("{ArrowLeft}{ArrowLeft}{ArrowLeft}");
  expect([document.activeElement === page.field(), page.field().value]).toEqual([true, "b"]);
});

test("a press on the field, its box or a pill calls onClick once", async () => {
  const onClick = vi.fn();
  const [searchable, setSearchable] = createSignal(false);
  const page = optionFieldPage(() => (
    <MultiSelect
      searchable={searchable()}
      defaultValue={["Apple"]}
      data={fruit}
      onClick={onClick}
    />
  ));
  await userEvent.click(box());
  expect(onClick).toHaveBeenCalledTimes(1);
  setSearchable(true);
  await atRest();
  await userEvent.click(page.field());
  expect(onClick).toHaveBeenCalledTimes(2);
  await userEvent.click(found(document.querySelector<HTMLElement>(".osechi-MultiSelect-pill")));
  expect(onClick).toHaveBeenCalledTimes(3);
});

test("a move the app takes later leaves the focus where the user put it", async () => {
  const [value, setValue] = createSignal<readonly string[]>(fruit);
  const page = optionFieldPage(() => (
    <>
      <MultiSelect searchable withPillsReorder value={value()} data={fruit} />
      <input aria-label="Another field" />
    </>
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{Escape}{ArrowLeft}{Alt>}{ArrowLeft}{/Alt}");
  const another = found(page.host.querySelector<HTMLElement>('[aria-label="Another field"]'));
  another.focus();
  setValue(["Apple", "Cherry", "Banana"]);
  await atRest();
  expect([pills(), document.activeElement === another]).toEqual([
    ["Apple", "Cherry", "Banana"],
    true,
  ]);
  await userEvent.click(page.field());
  await userEvent.keyboard("{Escape}{ArrowLeft}{Alt>}{ArrowLeft}{/Alt}");
  await userEvent.click(page.field());
  await userEvent.keyboard("ban");
  setValue(["Apple", "Banana", "Cherry"]);
  await atRest();
  expect([document.activeElement === page.field(), page.field().value]).toEqual([true, "ban"]);
});

test("a move the app takes later leaves the focus on a pill of another field", async () => {
  const [value, setValue] = createSignal<readonly string[]>(fruit);
  const page = optionFieldPage(() => (
    <>
      <MultiSelect searchable withPillsReorder value={value()} data={fruit} />
      <MultiSelect searchable withPillsReorder defaultValue={["Fig"]} label="Second" />
    </>
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{Escape}{ArrowLeft}{Alt>}{ArrowLeft}{/Alt}");
  await userEvent.click(found(page.host.querySelectorAll<HTMLElement>('[role="combobox"]')[1]));
  await userEvent.keyboard("{Escape}{ArrowLeft}");
  const fig = document.activeElement;
  setValue(["Apple", "Cherry", "Banana"]);
  await atRest();
  expect([fig?.textContent, document.activeElement === fig]).toEqual(["Fig", true]);
});

test("a pill the app draws keeps its element while it is dragged, and the focus once moved", async () => {
  const page = optionFieldPage(() => (
    <MultiSelect
      searchable
      withPillsReorder
      defaultValue={fruit}
      data={fruit}
      onChange={() => flush()}
      renderPill={({ value, reorderProps }) => (
        <button type="button" class="own" {...reorderProps}>
          {value}
        </button>
      )}
    />
  ));
  const own = () => [...document.querySelectorAll<HTMLElement>(".own")];
  const [dragged] = own();
  const send = (target: HTMLElement | undefined, type: string) =>
    target?.dispatchEvent(
      new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() }),
    );
  send(dragged, "dragstart");
  await expect.poll(() => own()[0]?.dataset.dragging).toBe("true");
  send(own()[1], "dragover");
  await atRest();
  expect([own()[0] === dragged, own()[1]?.dataset.dragOver]).toEqual([true, "before"]);
  send(dragged, "dragend");
  await atRest();
  await userEvent.click(page.field());
  await userEvent.keyboard("{Escape}{ArrowLeft}{Alt>}{ArrowLeft}{/Alt}");
  await atRest();
  expect([own().map(({ textContent }) => textContent), focusedText()]).toEqual([
    ["Apple", "Cherry", "Banana"],
    "Cherry",
  ]);
});
