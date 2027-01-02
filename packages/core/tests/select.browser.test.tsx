import { type JSX, render } from "@solidjs/web";
import {
  action,
  createMemo,
  createSignal,
  Errored,
  flush,
  Loading,
  onSettled,
  Show,
} from "solid-js";
import { beforeAll, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import type { SelectStore } from "#/src/index.ts";
import { atRest } from "#/tests/moments.ts";
import { found, optionFieldPage, write } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { createSelect, OsechiProvider, Select } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const fruit = ["Apple", "Banana", "Cherry"];

test("a press on an option chooses it, tells its option, shows its label and sends its value", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => (
    <Select
      name="fruit"
      onChange={onChange}
      data={[
        { value: "a", label: "Apple" },
        { value: "b", label: "Banana" },
      ]}
    />
  ));
  await userEvent.click(page.field());
  expect(page.isOpen()).toBe(true);
  await userEvent.click(page.option("Banana"));
  expect(onChange.mock.calls).toEqual([["b", { value: "b", label: "Banana" }]]);
  expect(page.field().value).toBe("Banana");
  expect(page.hidden().value).toBe("b");
  expect(page.isOpen()).toBe(false);
  expect(document.activeElement).toBe(page.field());
});

test("the chosen option pressed again leaves nothing chosen, unless allowDeselect is off", async () => {
  const onChange = vi.fn();
  const [allowDeselect, setAllowDeselect] = createSignal(false);
  const page = optionFieldPage(() => (
    <Select defaultValue="Apple" data={fruit} allowDeselect={allowDeselect()} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.option("Apple"));
  expect([page.field().value, onChange.mock.calls]).toEqual(["Apple", []]);
  setAllowDeselect(true);
  await userEvent.click(page.field());
  await userEvent.click(page.option("Apple"));
  expect([page.field().value, onChange.mock.calls]).toEqual(["", [[null, null]]]);
});

test("a value the app holds stays until the app takes the choice, with its label in the field", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => (
    <Select searchable value="Apple" data={fruit} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await userEvent.fill(page.field(), "ban");
  await userEvent.click(page.option("Banana"));
  await atRest();
  expect(onChange).toHaveBeenCalledWith("Banana", { value: "Banana", label: "Banana" });
  expect([page.field().value, page.hidden().value]).toEqual(["Apple", "Apple"]);
});

test("typing keeps the options whose label has the text, and leaving the field brings the label back", async () => {
  const page = optionFieldPage(() => (
    <Select searchable defaultValue="Apple" data={fruit} nothingFoundMessage="Nothing" />
  ));
  await userEvent.click(page.field());
  expect(page.labels()).toEqual(fruit);
  await userEvent.clear(page.field());
  await userEvent.type(page.field(), "an");
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
  await userEvent.type(page.field(), "zz");
  await atRest();
  expect(page.labels()).toEqual([]);
  expect(page.list()?.textContent).toBe("");
  expect(document.querySelector(".osechi-Select-empty")?.textContent).toBe("Nothing");
  page.field().blur();
  await atRest();
  expect([page.field().value, page.isOpen()]).toEqual(["Apple", false]);
});

test("the keys open the dropdown at the chosen option and choose the next one", async () => {
  const page = optionFieldPage(() => <Select defaultValue="Apple" data={fruit} />);
  page.field().focus();
  await userEvent.keyboard("{ArrowDown}");
  await atRest();
  expect([page.isOpen(), page.selected()]).toEqual([true, "Apple"]);
  await userEvent.keyboard("{ArrowDown}{Enter}");
  expect([page.isOpen(), page.field().value]).toEqual([false, "Banana"]);
});

test("the first option is selected when the dropdown opens and as the text changes, when asked", async () => {
  const page = optionFieldPage(() => (
    <Select searchable data={fruit} selectFirstOptionOnChange selectFirstOptionOnDropdownOpen />
  ));
  await userEvent.click(page.field());
  await atRest();
  expect(page.selected()).toBe("Apple");
  await userEvent.type(page.field(), "c");
  await atRest();
  expect(page.selected()).toBe("Cherry");
  await userEvent.keyboard("{Enter}");
  expect(page.field().value).toBe("Cherry");
});

test("leaving the field chooses the option the keys have selected, when autoSelectOnBlur is on", async () => {
  const page = optionFieldPage(() => (
    <>
      <button type="button">Next</button>
      <Select data={fruit} autoSelectOnBlur />
    </>
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  await userEvent.click(found(page.host.querySelector("button")));
  await atRest();
  expect(page.field().value).toBe("Banana");
});

test("leaving the field chooses nothing of its own accord", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => <Select data={fruit} onChange={onChange} />);
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}");
  expect(page.selected()).toBe("Apple");
  page.field().blur();
  await atRest();
  expect([page.field().value, onChange.mock.calls]).toEqual(["", []]);
});

test("the space bar opens a Select, and writes a space in one that is searchable", async () => {
  const page = optionFieldPage(() => <Select data={fruit} />);
  page.field().focus();
  await userEvent.keyboard(" ");
  expect(page.isOpen()).toBe(true);
  const searchable = optionFieldPage(() => <Select searchable data={fruit} />);
  searchable.field().focus();
  await userEvent.keyboard(" ");
  expect(searchable.field().value).toBe(" ");
});

test("the list opens over 150 milliseconds, and closes at once under a field that is typed in", () => {
  const timesOf = (searchable: boolean) => {
    const page = optionFieldPage(() => (
      <Select searchable={searchable} data={fruit} defaultDropdownOpened />
    ));
    const dropdown = found(
      document
        .getElementById(String(page.field().getAttribute("aria-controls")))
        ?.closest<HTMLElement>(".osechi-Select-dropdown"),
    );
    return ["enter", "exit"].map((way) =>
      dropdown.style.getPropertyValue(`--layer-${way}-duration`),
    );
  };
  expect(timesOf(true)).toEqual(["150ms", "0ms"]);
  expect(timesOf(false)).toEqual(["150ms", "150ms"]);
});

test("the option that leaving the field chose can be taken back by a press on it", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => <Select autoSelectOnBlur data={fruit} onChange={onChange} />);
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}{ArrowDown}");
  page.field().blur();
  await atRest();
  const chosen = page.field().value;
  expect(fruit).toContain(chosen);
  await userEvent.click(page.field());
  await userEvent.click(page.option(chosen));
  expect(page.field().value).toBe("");
  expect(onChange).toHaveBeenLastCalledWith(null, null);
});

test("a Select that is open with a text from the start selects no option until the text changes", async () => {
  const page = optionFieldPage(() => (
    <Select
      searchable
      defaultDropdownOpened
      defaultSearchValue="an"
      selectFirstOptionOnChange
      data={fruit}
    />
  ));
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
  expect(page.selected()).toBeUndefined();
  page.field().focus();
  await write(page.field(), "a");
  expect(page.selected()).toBe("Apple");
});

test("the app hears a press on the field", async () => {
  const onClick = vi.fn();
  const page = optionFieldPage(() => <Select data={fruit} onClick={onClick} />);
  await userEvent.click(page.field());
  expect(onClick).toHaveBeenCalledTimes(1);
});

test("an option selected before a close is not announced when the dropdown opens again", async () => {
  const page = optionFieldPage(() => <Select data={fruit} />);
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}");
  expect(page.field().getAttribute("aria-activedescendant")).toBe(page.option("Apple").id);
  await userEvent.keyboard("{Escape}");
  await userEvent.click(page.field());
  await atRest();
  expect(page.isOpen()).toBe(true);
  expect(page.field().hasAttribute("aria-activedescendant")).toBe(false);
});

test("the clear button empties the value and the text, and is there only while there is one", async () => {
  const calls: unknown[] = [];
  const page = optionFieldPage(() => (
    <Select
      clearable
      defaultValue={false}
      data={[
        { value: false, label: "Off" },
        { value: true, label: "On" },
      ]}
      onChange={(...told) => calls.push(told)}
      onClear={() => calls.push("clear")}
    />
  ));
  const button = () => page.host.querySelector<HTMLElement>(".osechi-InputClearButton-root");
  await userEvent.click(found(button()));
  await atRest();
  expect(calls).toEqual([[null, null], "clear"]);
  expect([page.field().value, button(), page.isOpen()]).toEqual(["", null, false]);
});

test("the app that keeps the text hears what is typed and each label that takes its place", async () => {
  const heard: string[] = [];
  const [value, setValue] = createSignal<string | null>("Apple");
  const [text, setText] = createSignal("");
  const page = optionFieldPage(() => (
    <Select
      searchable
      data={fruit}
      value={value()}
      onChange={(next) => setValue(next)}
      searchValue={text()}
      onSearchChange={(next) => {
        heard.push(next);
        setText(next);
      }}
    />
  ));
  await atRest();
  expect([heard, page.field().value]).toEqual([["Apple"], "Apple"]);
  await userEvent.click(page.field());
  await userEvent.keyboard("{End}{Backspace}");
  await atRest();
  expect(page.field().value).toBe("Appl");
  setValue("Cherry");
  await atRest();
  expect([heard, page.field().value]).toEqual([["Apple", "Appl", "Cherry"], "Cherry"]);
});

test("a text the app writes itself makes place for the label when the user leaves the field", async () => {
  const [text, setText] = createSignal("Ban");
  const page = optionFieldPage(() => (
    <Select searchable data={fruit} searchValue={text()} onSearchChange={(next) => setText(next)} />
  ));
  await atRest();
  expect(page.field().value).toBe("Ban");
  page.field().focus();
  page.field().blur();
  await atRest();
  expect(page.field().value).toBe("");
});

test("the text typed stays while data is made again or arrives late", async () => {
  const [data, setData] = createSignal<string[]>([]);
  const page = optionFieldPage(() => (
    <Select searchable defaultValue="Banana" data={[...data()]} />
  ));
  await userEvent.click(page.field());
  await userEvent.type(page.field(), "an");
  setData(fruit);
  await atRest();
  expect([page.field().value, page.labels()]).toEqual(["an", ["Banana"]]);
  setData([...fruit, "Mango"]);
  await atRest();
  expect([page.field().value, page.labels()]).toEqual(["an", ["Banana", "Mango"]]);
  page.field().blur();
  await atRest();
  expect(page.field().value).toBe("Banana");
});

test("a text written from outside chooses the one enabled option of that label, and no other", async () => {
  const onSearchChange = vi.fn();
  const page = optionFieldPage(() => (
    <Select
      searchable
      data={[{ group: "Red", items: ["Apple", { value: "Cherry", disabled: true }] }, "Banana"]}
      onSearchChange={onSearchChange}
    />
  ));
  await write(page.field(), " aPPle ");
  expect([page.field().value, page.hidden().value]).toEqual(["Apple", "Apple"]);
  for (const text of ["Cherry", "Lemon"]) {
    await write(page.field(), text);
    expect([page.field().value, page.hidden().value, page.isOpen()], text).toEqual([
      "Apple",
      "Apple",
      false,
    ]);
    expect(onSearchChange).not.toHaveBeenCalledWith(text);
  }
});

test("a suggestion the browser fills in chooses its option, and one with no option is a text to look for", async () => {
  const page = optionFieldPage(() => <Select searchable data={fruit} />);
  page.field().focus();
  await write(page.field(), "banana");
  expect([page.hidden().value, page.isOpen()]).toEqual(["Banana", false]);
  await write(page.field(), "err");
  expect([page.field().value, page.labels()]).toEqual(["err", ["Cherry"]]);
});

test("a read-only and a disabled field open nothing and take no text from outside", async () => {
  const [disabled, setDisabled] = createSignal(false);
  const page = optionFieldPage(() => (
    <Select
      searchable
      readOnly={!disabled()}
      disabled={disabled()}
      defaultValue="Apple"
      data={fruit}
    />
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}");
  expect(page.isOpen()).toBe(false);
  await write(page.field(), "Banana");
  expect(page.field().value).toBe("Apple");
  setDisabled(true);
  flush();
  expect(page.hidden().disabled).toBe(true);
});

test("a reset of the form leaves the value and its label in the field", async () => {
  const page = optionFieldPage(() => (
    <form>
      <Select name="fruit" data={fruit} />
    </form>
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.option("Cherry"));
  const form = found(page.host.querySelector("form"));
  form.reset();
  await atRest();
  expect([page.field().value, new FormData(form).get("fruit")]).toEqual(["Cherry", "Cherry"]);
});

test("the list has the name of the field, by its label or by aria-label", () => {
  const [order, setOrder] = createSignal<readonly ("label" | "input")[]>(["label", "input"]);
  const page = optionFieldPage(() => (
    <Select label="Fruit" aria-label="Other" inputWrapperOrder={order()} data={fruit} />
  ));
  const named = () => page.list()?.getAttribute("aria-labelledby");
  expect(document.getElementById(found(named()))?.textContent).toBe("Fruit");
  setOrder(["input"]);
  flush();
  expect([named(), page.list()?.getAttribute("aria-label")]).toEqual([null, "Other"]);
});

test("two options with one value are refused", async () => {
  const page = optionFieldPage(() => (
    <Errored fallback={(error) => <p>{String(error())}</p>}>
      <Select data={["Apple", { group: "Red", items: ["Apple"] }]} />
    </Errored>
  ));
  await atRest();
  expect(page.host.textContent).toContain('the value "Apple"');
});

function storePage(view: (store: SelectStore) => JSX.Element, options: Library.SelectStoreOptions) {
  const made: { store?: SelectStore } = {};
  const page = optionFieldPage(() => {
    const store = createSelect(options);
    made.store = store;
    return view(store);
  });
  return { ...page, store: found(made.store) };
}

test("a store keeps the value, the text and the dropdown, in place of the props", async () => {
  const ignored = vi.fn();
  const onChange = vi.fn();
  const { store, ...page } = storePage(
    (store) => <Select store={store} searchable data={fruit} value="Cherry" onChange={ignored} />,
    { defaultValue: "Apple", onChange },
  );
  expect([page.field().value, store.getSearch()]).toEqual(["Apple", "Apple"]);
  store.setValue("Banana");
  expect([store.getValue(), store.getValueOption()?.label]).toEqual(["Banana", "Banana"]);
  flush();
  await atRest();
  expect(page.field().value).toBe("Banana");
  expect(onChange).toHaveBeenCalledWith("Banana", { value: "Banana", label: "Banana" });
  expect(ignored).not.toHaveBeenCalled();
  store.setSearch("Ch");
  expect(store.getSearch()).toBe("Ch");
  store.openDropdown();
  await atRest();
  expect([page.isOpen(), page.labels()]).toEqual([true, ["Cherry"]]);
  store.resetSearch();
  await atRest();
  expect(page.field().value).toBe("Banana");
});

test("a value keeps its label when data has it no longer or not yet", async () => {
  const [data, setData] = createSignal(["Apple", "Banana"]);
  const { store, ...page } = storePage((store) => <Select store={store} data={data()} />, {
    defaultValue: "Apple",
  });
  setData(["Banana"]);
  await atRest();
  expect(page.field().value).toBe("Apple");
  store.setValue("lemon", { value: "lemon", label: "Lemon" });
  await atRest();
  expect(page.field().value).toBe("Lemon");
});

test("an app can offer the text itself as a new option", async () => {
  const [items, setItems] = createSignal(["Apple"]);
  const isNew = (text: string) => text !== "" && !items().includes(text);
  const page = storePage(
    (store) => (
      <Select
        store={store}
        searchable
        data={isNew(store.search().trim()) ? [...items(), store.search().trim()] : items()}
        renderOption={({ option }) =>
          isNew(option.value) ? `Create ${option.label}` : option.label
        }
      />
    ),
    {
      onChange: (value) => {
        if (value !== null && isNew(value)) setItems((held) => [...held, value]);
      },
    },
  );
  await userEvent.click(page.field());
  await userEvent.type(page.field(), "Lime");
  await atRest();
  expect(page.labels()).toEqual(["Create Lime"]);
  await userEvent.click(page.option("Create Lime"));
  await atRest();
  page.field().blur();
  await atRest();
  expect([page.field().value, items()]).toEqual(["Lime", ["Apple", "Lime"]]);
});

for (const heldByTheApp of [true, false]) {
  test(`a Select that a choice removes tells that it closes, and comes back closed, ${heldByTheApp ? "held by the app" : "uncontrolled"}`, async () => {
    const said: string[] = [];
    const [opened, setOpened] = createSignal(false);
    const first = {
      chosen: (value: string | null) => {
        said.push(`change ${value}`);
        setRow(undefined);
      },
      opens: () => {
        said.push("open");
        setOpened(true);
      },
      closes: () => {
        said.push("close");
        setOpened(false);
      },
    };
    const [row, setRow] = createSignal<typeof first | undefined>(first);
    const page = optionFieldPage(() => (
      <Show when={row()}>
        {(shown) => (
          <Select
            data={fruit}
            dropdownOpened={heldByTheApp ? opened() : undefined}
            onChange={shown().chosen}
            onDropdownOpen={shown().opens}
            onDropdownClose={shown().closes}
          />
        )}
      </Show>
    ));
    await userEvent.click(page.field());
    await atRest();
    await userEvent.click(page.option("Banana"));
    await atRest();
    expect(page.host.querySelector('[role="combobox"]')).toBeNull();
    expect(said).toEqual(["open", "change Banana", "close"]);
    setRow(first);
    await atRest();
    expect(page.isOpen()).toBe(false);
  });
}

const scripts: Record<string, (run: () => void) => void> = {
  onSettled: (run) => onSettled(run),
  "an action": (run) => {
    const act = action(function* () {
      run();
      yield Promise.resolve();
    });
    onSettled(() => {
      setTimeout(() => void act());
    });
  },
};

const openings: Record<string, (store: SelectStore, field: () => HTMLElement) => void> = {
  "a click that code makes": (_, field) => field().click(),
  "a call of openDropdown": (store) => store.openDropdown(),
};

for (const [where, runs] of Object.entries(scripts)) {
  for (const [how, opens] of Object.entries(openings)) {
    test(`${how} in ${where} opens the dropdown`, async () => {
      const page = optionFieldPage(() => {
        const store = createSelect();
        runs(() =>
          opens(store, () => found(document.querySelector<HTMLElement>('[role="combobox"]'))),
        );
        return <Select store={store} data={fruit} />;
      });
      await expect.poll(page.isOpen).toBe(true);
    });
  }
}

test("a choice that brings another Select to the page opens it from its onSettled", async () => {
  const [city, setCity] = createSignal(false);
  const City = () => {
    const store = createSelect();
    onSettled(() => store.openDropdown());
    return <Select store={store} data={["Osaka"]} data-testid="city" />;
  };
  const page = optionFieldPage(() => (
    <>
      <Select data={fruit} onChange={() => setCity(true)} />
      <Show when={city()}>
        <City />
      </Show>
    </>
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.option("Banana"));
  await atRest();
  expect(page.isOpen()).toBe(false);
  expect(found(page.host.querySelector("[data-testid=city]")).getAttribute("aria-expanded")).toBe(
    "true",
  );
});

test("a choice made with Enter closes the dropdown, which opens again while the load that onChange started goes on", async () => {
  const load = Promise.withResolvers<string>();
  const [asked, setAsked] = createSignal(false);
  const Page = () => {
    const data = createMemo(() => (asked() ? load.promise : "before"));
    return (
      <>
        <Select data={fruit} onChange={() => setAsked(true)} />
        <Loading fallback="...">
          <output>{data()}</output>
        </Loading>
      </>
    );
  };
  const page = optionFieldPage(() => <Page />);
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}{Enter}");
  await atRest();
  expect(page.field().value).toBe("Apple");
  expect(page.isOpen()).toBe(false);
  await userEvent.click(page.field());
  await atRest();
  await expect.element(page.option("Banana")).toBeVisible();
  load.resolve("after");
  await expect.poll(() => page.host.querySelector("output")?.textContent).toBe("after");
});

for (const searchable of [true, false]) {
  test(`with autoSelectOnBlur, a ${searchable ? "searchable" : "plain"} field that the user only opens and leaves keeps its value`, async () => {
    const onChange = vi.fn();
    const page = optionFieldPage(() => (
      <Select
        autoSelectOnBlur
        data={fruit}
        defaultValue="Banana"
        searchable={searchable}
        onChange={onChange}
      />
    ));
    const pass = async (keys: string) => {
      await userEvent.click(page.field());
      await atRest();
      if (keys !== "") await userEvent.keyboard(keys);
      page.field().blur();
      await atRest();
    };
    await pass("");
    await pass("{ArrowDown}{ArrowUp}");
    expect([page.field().value, page.isOpen()]).toEqual(["Banana", false]);
    expect(onChange).not.toHaveBeenCalled();
    await pass("{ArrowDown}");
    expect(onChange.mock.calls).toEqual([["Cherry", { value: "Cherry", label: "Cherry" }]]);
  });
}

test("Enter after an edit of the chosen label takes back no choice", async () => {
  const onChange = vi.fn();
  const page = optionFieldPage(() => (
    <Select searchable openOnFocus={false} defaultValue="Banana" data={fruit} onChange={onChange} />
  ));
  page.field().focus();
  await userEvent.keyboard("{End}{Backspace}");
  await atRest();
  expect(page.labels()).toEqual(["Banana"]);
  await userEvent.keyboard("{Enter}");
  await atRest();
  expect(onChange).not.toHaveBeenCalled();
});

for (const [name, setup] of [
  ["selectFirstOptionOnChange", { selectFirstOptionOnChange: true }],
  [
    "selectFirstOptionOnDropdownOpen",
    { selectFirstOptionOnDropdownOpen: true, openOnFocus: false },
  ],
] as const) {
  test(`with ${name}, Enter after an edit of the chosen label keeps the choice`, async () => {
    const onChange = vi.fn();
    const page = optionFieldPage(() => (
      <Select searchable {...setup} defaultValue="Banana" data={fruit} onChange={onChange} />
    ));
    page.field().focus();
    await userEvent.keyboard("{End}{Backspace}");
    await expect.poll(page.selected).toBe("Banana");
    await userEvent.keyboard("{Enter}");
    await atRest();
    expect([onChange.mock.calls, page.field().value, page.isOpen()]).toEqual([[], "Banana", false]);
  });
}

test("a chosen label that is mended marks no other option, and leaving the field keeps the choice", async () => {
  const onChange = vi.fn();
  const onOptionSubmit = vi.fn();
  const page = optionFieldPage(() => (
    <Select
      searchable
      selectFirstOptionOnChange
      autoSelectOnBlur
      defaultValue="Banana"
      data={fruit}
      onChange={onChange}
      onOptionSubmit={onOptionSubmit}
    />
  ));
  page.field().focus();
  await userEvent.keyboard("{End}{Backspace}a");
  await atRest();
  expect([page.field().value, page.labels(), page.selected()]).toEqual([
    "Banana",
    fruit,
    undefined,
  ]);
  await userEvent.keyboard("{Enter}");
  expect([onChange.mock.calls, page.isOpen()]).toEqual([[], true]);
  await userEvent.keyboard("{ArrowDown}{ArrowUp}{ArrowDown}{ArrowDown}");
  expect(page.selected()).toBe("Banana");
  page.field().blur();
  await atRest();
  expect([onChange.mock.calls, onOptionSubmit.mock.calls]).toEqual([[], []]);
});

test("Enter chooses the option that is marked once the options of an open dropdown change", async () => {
  const onChange = vi.fn();
  const [data, setData] = createSignal(fruit);
  const page = optionFieldPage(() => (
    <Select defaultValue="Apple" allowDeselect={false} data={data()} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}");
  expect(page.selected()).toBe("Banana");
  setData(["Avocado", ...fruit]);
  await atRest();
  expect(page.selected()).toBe("Banana");
  await userEvent.keyboard("{Enter}");
  expect(onChange.mock.calls.map(([value]) => value)).toEqual(["Banana"]);
});

test("Enter chooses no option in place of the value once the options of an open dropdown change", async () => {
  const onChange = vi.fn();
  const [data, setData] = createSignal(fruit);
  const page = optionFieldPage(() => (
    <Select defaultValue="Banana" allowDeselect={false} data={data()} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await atRest();
  setData(["Avocado", ...fruit]);
  await atRest();
  await userEvent.keyboard("{Enter}");
  expect([onChange.mock.calls, page.hidden().value]).toEqual([[], "Banana"]);
});

test("Enter chooses nothing after a store writes the text of an open dropdown", async () => {
  const onChange = vi.fn();
  const held: { store?: SelectStore } = {};
  const Page = () => {
    held.store = createSelect({ defaultValue: "Banana", onChange });
    return <Select searchable store={held.store} data={fruit} />;
  };
  const page = optionFieldPage(() => <Page />);
  await userEvent.click(page.field());
  await atRest();
  held.store?.setSearch("e");
  await atRest();
  expect(page.labels()).toEqual(["Apple", "Cherry"]);
  await userEvent.keyboard("{Enter}");
  expect(onChange).not.toHaveBeenCalled();
});

test("options that load later under Loading show with the label of the value", async () => {
  const load = Promise.withResolvers<string[]>();
  const Page = () => {
    const data = createMemo(() => load.promise);
    return (
      <Loading fallback="wait">
        <Select data={data()} defaultValue="Banana" />
      </Loading>
    );
  };
  const page = optionFieldPage(() => <Page />);
  expect(page.host.textContent).toBe("wait");
  load.resolve(fruit);
  await expect.poll(() => page.host.querySelector("input")?.value).toBe("Banana");
});

for (const [does, act, text, labels] of [
  ["typing", "an", "an", ["Banana"]],
  ["choosing", "{ArrowDown}{Enter}", "Apple", fruit],
] as const) {
  test(`${does} while the options load again keeps the field, its focus and its text`, async () => {
    const [round, setRound] = createSignal(0);
    const loads = [Promise.resolve(fruit), Promise.withResolvers<string[]>()] as const;
    const Page = () => {
      const data = createMemo(() => (round() === 0 ? loads[0] : loads[1].promise));
      return (
        <Loading fallback="wait">
          <Select searchable data={data()} />
        </Loading>
      );
    };
    const page = optionFieldPage(() => <Page />);
    await expect.poll(() => page.host.querySelector("input")).not.toBeNull();
    const field = page.field();
    await userEvent.click(field);
    setRound(1);
    await atRest();
    await userEvent.keyboard(act);
    await atRest();
    const now = () => [page.field() === field, document.activeElement === field, field.value];
    expect(now()).toEqual([true, true, text]);
    loads[1].resolve([...fruit]);
    await atRest();
    expect([...now(), page.labels()]).toEqual([true, true, text, labels]);
  });
}

test("a change of data leaves the text that the app holds", async () => {
  const [text, setText] = createSignal("Ban");
  const [data, setData] = createSignal<readonly string[]>([]);
  const page = optionFieldPage(() => (
    <Select
      searchable
      searchValue={text()}
      data={data()}
      onSearchChange={(next) => setText(next)}
    />
  ));
  for (const next of [fruit, [...fruit, "Damson"]]) {
    setData(next);
    await atRest();
    expect([text(), page.field().value]).toEqual(["Ban", "Ban"]);
  }
});

test("a button in nothingFoundMessage can be pressed", async () => {
  const create = vi.fn();
  const page = optionFieldPage(() => (
    <Select
      searchable
      data={[]}
      nothingFoundMessage={
        <button type="button" onClick={create}>
          Create
        </button>
      }
    />
  ));
  await userEvent.click(page.field());
  await atRest();
  await userEvent.click(found(document.querySelector(".osechi-Select-empty button")));
  expect(create).toHaveBeenCalledOnce();
  expect(page.isOpen()).toBe(true);
});

test("a press on the edge of an open dropdown leaves the focus in the field", async () => {
  const page = optionFieldPage(() => <Select searchable data={[]} nothingFoundMessage="Nothing" />);
  await userEvent.click(page.field());
  await atRest();
  await userEvent.click(found(document.querySelector<HTMLElement>(".osechi-Select-dropdown")), {
    position: { x: 20, y: 2 },
  });
  await atRest();
  expect([document.activeElement === page.field(), page.isOpen()]).toEqual([true, true]);
});

test("a Select with a store tells nothing to the props that the store takes the place of", async () => {
  const heard = vi.fn();
  const [value, setValue] = createSignal("Apple");
  optionFieldPage(() => (
    <Select
      searchable
      store={createSelect()}
      data={fruit}
      value={value()}
      searchValue="x"
      onSearchChange={heard}
    />
  ));
  setValue("Banana");
  await atRest();
  expect(heard).not.toHaveBeenCalled();
});

test("the room for the clear button beside the arrow follows the theme's scale", async () => {
  const [scale, setScale] = createSignal(1);
  const page = optionFieldPage(() => (
    <OsechiProvider theme={{ scale: scale() }}>
      <Select clearable defaultValue="Apple" data={fruit} />
    </OsechiProvider>
  ));
  const room = () => Number.parseFloat(getComputedStyle(page.field()).paddingInlineEnd);
  const before = room();
  setScale(2);
  await atRest();
  expect(room()).toBeCloseTo(before * 2, 1);
});

test("the options of a group stay the same elements when data is made again", async () => {
  const made = () => [{ group: "Fruit", items: [...fruit] }];
  const [data, setData] = createSignal(made());
  const page = optionFieldPage(() => <Select data={data()} defaultDropdownOpened />);
  await atRest();
  const before = page.options();
  expect(before.length).toBe(3);
  setData(made());
  await atRest();
  expect(page.options().every((option, index) => option === before[index])).toBe(true);
  setData([{ group: "Fruit", items: fruit.slice(1) }]);
  await atRest();
  expect(page.options().map((option) => before.indexOf(option))).toEqual([1, 2]);
});

test("with floatingHeight viewport a long list ends inside the view and scrolls", async () => {
  const many = Array.from({ length: 200 }, (_, index) => `Option ${index}`);
  optionFieldPage(() => <Select data={many} floatingHeight="viewport" defaultDropdownOpened />);
  await atRest();
  const list = found(document.querySelector('[role="listbox"]'));
  const viewport = found(list.closest("[class*=ScrollArea-viewport]"));
  expect(viewport.scrollHeight).toBeGreaterThan(viewport.clientHeight);
  expect(viewport.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight);
});

test("typing in a Select inside a shadow root keeps the options that have the text", async () => {
  const outside = document.body.appendChild(document.createElement("div"));
  onTestFinished(() => outside.remove());
  const host = outside.attachShadow({ mode: "open" });
  const dispose = render(() => <Select searchable aria-label="Fruit" data={fruit} />, host);
  onTestFinished(dispose);
  flush();
  const field = found(host.querySelector<HTMLInputElement>('[role="combobox"]'));
  field.focus();
  await userEvent.keyboard("an");
  await atRest();
  expect(field.value).toBe("an");
  const options = document.querySelectorAll('[role="listbox"] [role="option"]');
  expect([...options].map((option) => option.textContent)).toEqual(["Banana"]);
});
