import { createMemo, createSignal, flush, Loading, Show } from "solid-js";
import { type JSX, render } from "@solidjs/web";
import { beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { found } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { ComboboxPopover, TextInput } = (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const fruit = ["Apple", "Banana", "Cherry"];

const target = () => (
  <ComboboxPopover.Target>
    <button type="button">Pick</button>
  </ComboboxPopover.Target>
);

function pageOf(view: () => JSX.Element) {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(view, host);
  onTestFinished(() => {
    dispose();
    host.remove();
  });
  flush();
  const button = () => found(host.querySelector<HTMLElement>('[role="combobox"]'));
  const list = () => found(document.querySelector<HTMLElement>('[role="listbox"]'));
  const options = () => [...list().querySelectorAll<HTMLElement>('[role="option"]')];
  return {
    host,
    button,
    list,
    labels: () => options().map((option) => option.textContent),
    option: (name: string) => found(options().find((option) => option.textContent === name)),
    checked: () =>
      options()
        .filter((option) => option.getAttribute("aria-selected") === "true")
        .map((option) => option.textContent),
    marked: () => list().querySelector("[data-combobox-selected]")?.textContent,
    isOpen: () => button().getAttribute("aria-expanded") === "true",
    sent: () => found(host.querySelector<HTMLInputElement>('input[type="hidden"]')).value,
    search: () => found(document.querySelector<HTMLInputElement>("input[placeholder]")),
  };
}

test("a press on the target opens the list and the next one closes it", async () => {
  const onDropdownOpen = vi.fn();
  const onDropdownClose = vi.fn();
  const page = pageOf(() => (
    <ComboboxPopover data={fruit} onDropdownOpen={onDropdownOpen} onDropdownClose={onDropdownClose}>
      {target()}
    </ComboboxPopover>
  ));
  expect(page.isOpen()).toBe(false);
  await userEvent.click(page.button());
  expect(page.isOpen()).toBe(true);
  await userEvent.click(page.button());
  expect(page.isOpen()).toBe(false);
  expect(onDropdownOpen).toHaveBeenCalledOnce();
  expect(onDropdownClose).toHaveBeenCalledOnce();
});

test("one option is chosen, closes the list, gives the focus back and is sent by a form", async () => {
  const told: unknown[] = [];
  const page = pageOf(() => (
    <ComboboxPopover
      name="fruit"
      data={fruit}
      onOptionSubmit={(value) => told.push(["submit", value])}
      onChange={(value) => told.push(["change", value])}
    >
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await userEvent.click(page.option("Banana"));
  await atRest();
  expect([page.isOpen(), page.checked(), page.sent()]).toEqual([false, ["Banana"], "Banana"]);
  expect(document.activeElement).toBe(page.button());
  await userEvent.click(page.button());
  await userEvent.click(page.option("Banana"));
  await atRest();
  expect([page.checked(), page.sent()]).toEqual([[], ""]);
  expect(told).toEqual([
    ["submit", "Banana"],
    ["change", "Banana"],
    ["submit", "Banana"],
    ["change", null],
  ]);
});

test("allowDeselect false keeps the chosen option", async () => {
  const onChange = vi.fn();
  const page = pageOf(() => (
    <ComboboxPopover data={fruit} defaultValue="Apple" allowDeselect={false} onChange={onChange}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await userEvent.click(page.option("Apple"));
  await atRest();
  expect(page.checked()).toEqual(["Apple"]);
  expect(onChange).not.toHaveBeenCalled();
});

test("multiple keeps the list open, adds and takes away options, and sends them joined", async () => {
  const onChange = vi.fn();
  const page = pageOf(() => (
    <ComboboxPopover multiple hiddenInputValuesDivider="|" data={fruit} onChange={onChange}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  expect(page.list().getAttribute("aria-multiselectable")).toBe("true");
  await userEvent.click(page.option("Banana"));
  await userEvent.click(page.option("Apple"));
  await atRest();
  expect([page.isOpen(), page.checked(), page.sent()]).toEqual([
    true,
    ["Apple", "Banana"],
    "Banana|Apple",
  ]);
  await userEvent.click(page.option("Banana"));
  await atRest();
  expect(page.checked()).toEqual(["Apple"]);
  expect(onChange.mock.calls).toEqual([[["Banana"]], [["Banana", "Apple"]], [["Apple"]]]);
});

test("an app that keeps the value decides what is chosen", async () => {
  const [value, setValue] = createSignal<string | null>("Apple");
  const onChange = vi.fn();
  const page = pageOf(() => (
    <ComboboxPopover data={fruit} value={value()} onChange={onChange}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await userEvent.click(page.option("Cherry"));
  await atRest();
  expect(onChange.mock.calls).toEqual([["Cherry"]]);
  expect(page.checked()).toEqual(["Apple"]);
  setValue("Cherry");
  await atRest();
  expect([page.checked(), page.sent()]).toEqual([["Cherry"], "Cherry"]);
});

test("the search takes the focus, narrows the options and is empty after a choice", async () => {
  const onSearchChange = vi.fn();
  const page = pageOf(() => (
    <ComboboxPopover
      searchable
      data={fruit}
      nothingFoundMessage="Nothing"
      onSearchChange={onSearchChange}
    >
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await expect.poll(() => document.activeElement).toBe(page.search());
  await userEvent.type(page.search(), "an");
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
  await userEvent.type(page.search(), "x");
  await atRest();
  expect(page.labels()).toEqual([]);
  expect(document.body.textContent).toContain("Nothing");
  await userEvent.clear(page.search());
  await userEvent.type(page.search(), "ch");
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await atRest();
  expect([page.isOpen(), page.checked(), page.search().value]).toEqual([false, ["Cherry"], ""]);
  expect(onSearchChange.mock.lastCall).toEqual([""]);
  expect(document.activeElement).toBe(page.button());
});

test("a search with no match and no message leaves its field on the page", async () => {
  const page = pageOf(() => (
    <ComboboxPopover searchable data={fruit}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await userEvent.type(page.search(), "x");
  await atRest();
  expect(page.labels()).toEqual([]);
  expect(page.search().checkVisibility()).toBe(true);
});

test("a press on the search field after a press on an option puts the caret in it", async () => {
  const page = pageOf(() => (
    <ComboboxPopover multiple searchable data={fruit}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await userEvent.click(page.option("Apple"));
  page.button().focus();
  await userEvent.click(page.search());
  expect(document.activeElement).toBe(page.search());
});

test("Escape in the search closes the list and gives the focus back", async () => {
  const page = pageOf(() => (
    <ComboboxPopover searchable data={fruit}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await expect.poll(() => document.activeElement).toBe(page.search());
  await userEvent.keyboard("{Escape}");
  await atRest();
  expect(page.isOpen()).toBe(false);
  expect(document.activeElement).toBe(page.button());
});

test("a press outside leaves the focus on what was pressed", async () => {
  const page = pageOf(() => (
    <>
      <ComboboxPopover searchable data={fruit}>
        {target()}
      </ComboboxPopover>
      <input data-outside="" style={{ position: "fixed", bottom: "0", right: "0" }} />
    </>
  ));
  await userEvent.click(page.button());
  const outside = found(page.host.querySelector<HTMLElement>("[data-outside]"));
  await userEvent.click(outside);
  await atRest();
  expect(page.isOpen()).toBe(false);
  expect(document.activeElement).toBe(outside);
});

test("the keys open the list at the chosen option and choose another", async () => {
  const page = pageOf(() => (
    <ComboboxPopover data={fruit} defaultValue="Apple">
      {target()}
    </ComboboxPopover>
  ));
  page.button().focus();
  await userEvent.keyboard("{ArrowDown}");
  await atRest();
  expect([page.isOpen(), page.marked()]).toEqual([true, "Apple"]);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await atRest();
  expect([page.isOpen(), page.checked()]).toEqual([false, ["Banana"]]);
});

test("the text of the target names the target and the list", async () => {
  const page = pageOf(() => <ComboboxPopover data={fruit}>{target()}</ComboboxPopover>);
  await atRest();
  expect(page.button().id).not.toBe("");
  expect(page.button().getAttribute("aria-labelledby")).toBe(page.button().id);
  expect(page.list().getAttribute("aria-labelledby")).toBe(page.button().id);
});

const named = (page: ReturnType<typeof pageOf>) => [
  page.button().id,
  page.button().getAttribute("aria-labelledby"),
  page.list().getAttribute("aria-labelledby"),
];

const withId = (id: string) => (
  <button type="button" id={id}>
    Pick
  </button>
);

for (const [where, targetWith] of [
  [
    "on its button",
    (id: () => string) => (
      <ComboboxPopover.Target>
        <button type="button" id={id()}>
          Pick
        </button>
      </ComboboxPopover.Target>
    ),
  ],
  [
    "on the part",
    (id: () => string) => (
      <ComboboxPopover.Target id={id()}>
        <button type="button">Pick</button>
      </ComboboxPopover.Target>
    ),
  ],
  [
    "in a function",
    (id: () => string) => (
      <ComboboxPopover.Target>
        {(given) => (
          <button {...given} type="button" id={id()}>
            Pick
          </button>
        )}
      </ComboboxPopover.Target>
    ),
  ],
] as const) {
  test(`an id ${where} stays and names the target and the list, also once it is another`, async () => {
    const [id, setId] = createSignal("one");
    const page = pageOf(() => <ComboboxPopover data={fruit}>{targetWith(id)}</ComboboxPopover>);
    await atRest();
    expect(named(page)).toEqual(["one", "one", "one"]);
    setId("two");
    await atRest();
    await userEvent.click(page.button());
    await atRest();
    expect(named(page)).toEqual(["two", "two", "two"]);
  });
}

test("a field in place of the button keeps the name of its label, and names the list", async () => {
  const page = pageOf(() => (
    <ComboboxPopover data={fruit}>
      <ComboboxPopover.Target id="field">
        <TextInput label="Fruit" readonly />
      </ComboboxPopover.Target>
    </ComboboxPopover>
  ));
  await atRest();
  expect(named(page)).toEqual(["field", null, "field"]);
  expect(page.host.querySelector("label")?.htmlFor).toBe("field");
});

test("a part whose id is undefined gives its target one", async () => {
  const page = pageOf(() => (
    <ComboboxPopover data={fruit}>
      <ComboboxPopover.Target id={undefined}>
        <button type="button">Pick</button>
      </ComboboxPopover.Target>
    </ComboboxPopover>
  ));
  await atRest();
  expect(page.button().id).not.toBe("");
  expect(new Set(named(page)).size).toBe(1);
});

test("an id taken off the part leaves the target, for another part to take", async () => {
  const [isFirst, setFirst] = createSignal(true);
  const popover = (id: () => string | undefined) => (
    <ComboboxPopover data={fruit}>
      <ComboboxPopover.Target id={id()}>
        <button type="button">Pick</button>
      </ComboboxPopover.Target>
    </ComboboxPopover>
  );
  const page = pageOf(() => (
    <>
      {popover(() => (isFirst() ? "shared" : undefined))}
      {popover(() => (isFirst() ? undefined : "shared"))}
    </>
  ));
  await atRest();
  setFirst(false);
  await atRest();
  const buttons = [...page.host.querySelectorAll<HTMLElement>('[role="combobox"]')];
  expect(buttons.map((button) => button.id === "shared")).toEqual([false, true]);
  expect(buttons.map((button) => button.getAttribute("aria-labelledby") === button.id)).toEqual([
    true,
    true,
  ]);
});

test("a button that takes the place of another keeps its own id", async () => {
  const [isFirst, setFirst] = createSignal(true);
  const page = pageOf(() => (
    <ComboboxPopover data={fruit}>
      <ComboboxPopover.Target>
        <Show when={isFirst()} fallback={withId("second")}>
          {withId("first")}
        </Show>
      </ComboboxPopover.Target>
    </ComboboxPopover>
  ));
  await atRest();
  setFirst(false);
  await atRest();
  expect(named(page)).toEqual(["second", "second", "second"]);
});

test("options that load later under Loading show once they are there", async () => {
  const load = Promise.withResolvers<string[]>();
  const Page = () => {
    const data = createMemo(() => load.promise);
    return (
      <Loading fallback="wait">
        <ComboboxPopover data={data()}>{target()}</ComboboxPopover>
      </Loading>
    );
  };
  const page = pageOf(() => <Page />);
  expect(page.host.textContent).toBe("wait");
  load.resolve(fruit);
  await expect.poll(() => page.host.querySelector('[role="combobox"]')).not.toBeNull();
  await userEvent.click(page.button());
  expect(page.labels()).toEqual(fruit);
});

test("a choice with multiple and searchable leaves the keys at the chosen option", async () => {
  const page = pageOf(() => (
    <ComboboxPopover multiple searchable data={fruit}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await expect.poll(() => document.activeElement).toBe(page.search());
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  await atRest();
  expect([page.checked(), page.marked()]).toEqual([["Banana"], "Banana"]);
  await userEvent.keyboard("ch");
  await atRest();
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await atRest();
  expect([page.search().value, page.marked()]).toEqual(["", "Cherry"]);
  await userEvent.keyboard("{ArrowUp}");
  expect(page.marked()).toBe("Banana");
});

test("an app that takes the component away on a choice hears the empty search", async () => {
  const [isThere, setThere] = createSignal(true);
  const [text, setText] = createSignal("");
  const page = pageOf(() => (
    <Show when={isThere()}>
      <ComboboxPopover
        searchable
        data={fruit}
        searchValue={text()}
        onSearchChange={(next) => setText(next)}
        onChange={() => setThere(false)}
      >
        {target()}
      </ComboboxPopover>
    </Show>
  ));
  await userEvent.click(page.button());
  await userEvent.type(page.search(), "b");
  await userEvent.click(page.option("Banana"));
  await atRest();
  expect(page.host.childElementCount).toBe(0);
  expect(text()).toBe("");
});

test("a list that starts open leaves the focus where it is", async () => {
  const page = pageOf(() => (
    <ComboboxPopover searchable defaultDropdownOpened data={fruit}>
      {target()}
    </ComboboxPopover>
  ));
  await atRest();
  expect(page.isOpen()).toBe(true);
  expect(document.activeElement).toBe(document.body);
});

test("the search takes the focus also when the app opens the list later than the press", async () => {
  const [isOpen, setOpen] = createSignal(false);
  const answer = Promise.withResolvers<void>();
  const page = pageOf(() => (
    <ComboboxPopover
      searchable
      data={fruit}
      dropdownOpened={isOpen()}
      onDropdownOpen={() => void answer.promise.then(() => setOpen(true))}
    >
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await atRest();
  expect(page.isOpen()).toBe(false);
  answer.resolve();
  await expect.poll(() => document.activeElement).toBe(page.search());
});

test("an app that opens the list at once in its handler has the focus in the search", async () => {
  const [isOpen, setOpen] = createSignal(false);
  const page = pageOf(() => (
    <ComboboxPopover
      searchable
      data={fruit}
      dropdownOpened={isOpen()}
      onDropdownOpen={() => {
        setOpen(true);
        flush();
      }}
    >
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await expect.poll(() => document.activeElement).toBe(page.search());
});

test("a list that the app opens after a refused press leaves the focus in another field", async () => {
  const [isOpen, setOpen] = createSignal(false);
  const page = pageOf(() => (
    <>
      <ComboboxPopover searchable data={fruit} dropdownOpened={isOpen()}>
        {target()}
      </ComboboxPopover>
      <input data-outside="" />
    </>
  ));
  await userEvent.click(page.button());
  const outside = found(page.host.querySelector<HTMLElement>("[data-outside]"));
  outside.focus();
  setOpen(true);
  await atRest();
  expect(page.isOpen()).toBe(true);
  expect(document.activeElement).toBe(outside);
});

test("a list as high as the viewport shows its last option under the search", async () => {
  const many = Array.from({ length: 80 }, (_, index) => `Option ${index}`);
  const page = pageOf(() => (
    <ComboboxPopover searchable data={many} comboboxProps={{ floatingHeight: "viewport" }}>
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  await atRest();
  const last = page.option("Option 79");
  last.scrollIntoView({ block: "end" });
  await atRest();
  const dropdown = found(last.closest<HTMLElement>('[data-floating-height="viewport"]'));
  expect(last.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    dropdown.getBoundingClientRect().bottom,
  );
  expect(page.search().getBoundingClientRect().top).toBeGreaterThanOrEqual(
    dropdown.getBoundingClientRect().top,
  );
});

test("an aria-label names the target and the list in place of the text", async () => {
  const page = pageOf(() => (
    <ComboboxPopover aria-label="Fruit" data={fruit}>
      {target()}
    </ComboboxPopover>
  ));
  await atRest();
  for (const element of [page.button(), page.list()]) {
    expect(element.getAttribute("aria-label")).toBe("Fruit");
    expect(element.hasAttribute("aria-labelledby")).toBe(false);
  }
});

test("with unstyled the dropdown that holds a search field has none of the library's looks", async () => {
  const page = pageOf(() => (
    <ComboboxPopover
      unstyled
      searchable
      data={fruit}
      comboboxProps={{ floatingHeight: "viewport" }}
    >
      {target()}
    </ComboboxPopover>
  ));
  await userEvent.click(page.button());
  const dropdown = found(page.list().closest("[data-floating-height]"));
  expect(getComputedStyle(dropdown).display).toBe("block");
});
