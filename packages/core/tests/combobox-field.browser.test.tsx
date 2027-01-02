import { createSignal, flush, For, lazy, Loading, Show } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";
import type { ComboboxStore, ComboboxTargetChildProps, ComboboxTargetProps } from "#/src/index.ts";

const {
  Combobox,
  createCombobox,
  createVirtualizedCombobox,
  Input,
  InputBase,
  OsechiProvider,
  PillsInput,
  TextInput,
} = library;

function page(
  child: () => ComboboxTargetProps["children"],
  {
    given = {},
    disabled,
  }: {
    readonly given?: Omit<ComboboxTargetProps, "children">;
    readonly disabled?: () => boolean;
  } = {},
) {
  const held: { store?: ComboboxStore } = {};
  function Page() {
    const store = createCombobox();
    held.store = store;
    return (
      <Combobox store={store} withinPortal={false} disabled={disabled?.()}>
        <Combobox.Target {...given}>{child()}</Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Fruit">
            <Combobox.Option value="Apple">Apple</Combobox.Option>
            <Combobox.Option value="Banana">Banana</Combobox.Option>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  }
  const made = shown(() => <Page />);
  const { store } = held;
  if (store === undefined) throw new Error("The page made no store.");
  return Object.assign(made, { store });
}

function press(target: Element, key: string): void {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true }),
  );
  flush();
}

async function isTheOnlyTarget(
  { host, store }: { readonly host: HTMLElement; readonly store: ComboboxStore },
  field: HTMLElement,
): Promise<void> {
  expect([...host.querySelectorAll('[aria-haspopup="listbox"]')]).toEqual([field]);
  store.focusTarget();
  await vi.waitFor(() => expect(document.activeElement).toBe(field));
  press(field, "ArrowDown");
  expect(store.dropdownOpened()).toBe(true);
  expect(store.getSelectedOptionIndex()).toBe(0);
  store.closeDropdown();
  store.resetSelectedOption();
  flush();
}

const kinds = {
  component: (name: string) => <TextInput aria-label={name} data-testid={name} />,
  element: (name: string) => <input aria-label={name} data-testid={name} />,
};

for (const [first, second] of [
  ["component", "component"],
  ["component", "element"],
  ["element", "component"],
] as const) {
  test(`${second === first ? "another" : "an"} ${second} that Show puts in place of an input ${first} becomes the target, and back`, async () => {
    const [isSecond, setSecond] = createSignal(false);
    using shows = page(() => (
      <Show when={isSecond()} fallback={kinds[first]("first")}>
        {kinds[second]("second")}
      </Show>
    ));
    await isTheOnlyTarget(shows, shows.get("first"));
    setSecond(true);
    flush();
    await isTheOnlyTarget(shows, shows.get("second"));
    setSecond(false);
    flush();
    await isTheOnlyTarget(shows, shows.get("first"));
  });
}

test("an element around a field is the target while the field is off the page", async () => {
  const [hasField, setHasField] = createSignal(false);
  using shows = page(() => (
    <div data-testid="around" tabindex="-1">
      <Show when={hasField()}>{kinds.component("field")}</Show>
    </div>
  ));
  await isTheOnlyTarget(shows, shows.get("around"));
  setHasField(true);
  flush();
  await isTheOnlyTarget(shows, shows.get("field"));
  setHasField(false);
  flush();
  await isTheOnlyTarget(shows, shows.get("around"));
});

test("an input component that loads later becomes the target", async () => {
  const Later = lazy(() => Promise.resolve({ default: () => kinds.component("later") }));
  using shows = page(() => (
    <Loading fallback={<input data-testid="waiting" />}>
      <Later />
    </Loading>
  ));
  await vi.waitFor(() => expect(shows.find("later")).not.toBeNull());
  await isTheOnlyTarget(shows, shows.get("later"));
});

test("the ref of a field in a target is called once, however often the dropdown opens and closes", () => {
  const refs: Element[] = [];
  using shows = page(() => (
    <TextInput data-testid="field" ref={(element: HTMLInputElement) => void refs.push(element)} />
  ));
  const field = shows.get("field");
  for (const key of ["ArrowDown", "ArrowDown", "Escape", "ArrowDown"]) press(field, key);
  expect(refs).toEqual([field]);
});

test("a field in a target keeps its ref when other props of its spread change", () => {
  const ref = vi.fn();
  const [title, setTitle] = createSignal("first");
  const rest = () => ({ title: title() });
  using shows = page(() => <TextInput data-testid="field" {...rest()} ref={ref} />);
  const field = shows.get("field");
  setTitle("second");
  flush();
  expect(field.title).toBe("second");
  expect(ref.mock.calls).toEqual([[field]]);
});

test("a field drawn as a select becomes the target, starts at its default, and calls its ref once", async () => {
  const ref = vi.fn();
  using shows = page(() => (
    <Input component="select" data-testid="select" defaultValue="uji" ref={ref}>
      <option value="nara">Nara</option>
      <option value="uji">Uji</option>
    </Input>
  ));
  const select = shows.get("select");
  expect(select).toHaveProperty("value", "uji");
  await isTheOnlyTarget(shows, select);
  expect(ref.mock.calls).toEqual([[select]]);
});

test("a field in a target that comes later with autofocus takes the focus", async () => {
  const [comes, setComes] = createSignal(false);
  using shows = page(() => (
    <Show when={comes()} fallback={<button type="button">Before</button>}>
      <TextInput aria-label="Fruit" data-testid="later" autofocus />
    </Show>
  ));
  setComes(true);
  flush();
  await vi.waitFor(() => expect(document.activeElement).toBe(shows.get("later")));
});

test("a handler that a target and its field both have runs for both, the field's first", () => {
  const heard: string[] = [];
  using shows = page(
    () => (
      <TextInput
        data-testid="field"
        onBlur={() => void heard.push("field's blur")}
        onInput={() => void heard.push("field's input")}
      />
    ),
    {
      given: {
        onBlur: () => void heard.push("target's blur"),
        onInput: () => void heard.push("target's input"),
      },
    },
  );
  const field = shows.get("field");
  field.focus();
  field.dispatchEvent(new InputEvent("input", { bubbles: true }));
  field.blur();
  expect(heard).toEqual(["field's input", "target's input", "field's blur", "target's blur"]);
});

test("a field that comes after the first in a target is no target, and only a click on the first is the target's too", async () => {
  const heard: string[] = [];
  const [hasSecond, setSecond] = createSignal(false);
  const field = (name: string) => (
    <TextInput aria-label={name} data-testid={name} onClick={() => void heard.push(name)} />
  );
  using shows = page(
    () => (
      <div>
        {field("first")}
        <Show when={hasSecond()}>{field("second")}</Show>
      </div>
    ),
    { given: { onClick: () => void heard.push("target") } },
  );
  setSecond(true);
  flush();
  await isTheOnlyTarget(shows, shows.get("first"));
  shows.get("first").click();
  shows.get("second").click();
  expect(heard).toEqual(["first", "target", "second"]);
});

test("an attribute that a target is given as undefined leaves the field its own", () => {
  const given = Object({ title: undefined });
  using shows = page(() => <TextInput data-testid="field" title="own" />, { given });
  expect(shows.get("field").title).toBe("own");
});

test("a PillsInput.Field in a target calls its ref once, and its onMouseDown before the target's", () => {
  const refs: Element[] = [];
  const heard: string[] = [];
  using shows = page(
    () => (
      <PillsInput.Field
        data-testid="field"
        ref={(element: HTMLInputElement) => void refs.push(element)}
        onMouseDown={() => void heard.push("field")}
      />
    ),
    { given: { onMouseDown: () => void heard.push("target") } },
  );
  const field = shows.get("field");
  field.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, cancelable: true }));
  expect(refs).toEqual([field]);
  expect(heard).toEqual(["field", "target"]);
});

test("an InputBase that is a div without its own ARIA is still the target", async () => {
  using shows = page(() => (
    <InputBase component="div" tabindex="0" withAria={false} data-testid="field" />
  ));
  await isTheOnlyTarget(shows, shows.get("field"));
});

test("a component that is no native control gives both handlers all that it calls them with", () => {
  const heard: unknown[][] = [];
  let pick = (..._given: unknown[]) => {};
  const Picker = (props: { onChange?: (...given: unknown[]) => void }) => {
    pick = (...given) => props.onChange?.(...given);
    return <button type="button">Pick</button>;
  };
  using _ = page(
    () => (
      <Input
        component={Picker}
        onChange={(...given: unknown[]) => void heard.push(["field", ...given])}
      />
    ),
    { given: { onChange: (...given: unknown[]) => void heard.push(["target", ...given]) } },
  );
  pick("b", { id: 1 });
  pick(null);
  expect(heard).toEqual([
    ["field", "b", { id: 1 }],
    ["target", "b", { id: 1 }],
    ["field", null],
    ["target", null],
  ]);
});

test("a text that is refused is put back at each edit, whether the field or its target refuses it", async () => {
  const refuses = {
    "the field, and its target hears of the whole text": [
      { onInput: () => {} },
      { onChange: () => {} },
    ],
    "the target": [{}, { onInput: () => {} }],
  } as const;
  for (const [who, [own, given]] of Object.entries(refuses)) {
    using shows = page(() => <TextInput data-testid="field" value="a" {...own} />, { given });
    const field = shows.get("field") as HTMLInputElement;
    field.value = "a1";
    field.dispatchEvent(new InputEvent("input", { bubbles: true }));
    await vi.waitFor(() => expect(field.value, who).toBe("a"));
  }
});

test("a field offers a completion unless it is read-only", () => {
  const [readonly, setReadonly] = createSignal(false);
  using shows = page(() => <TextInput data-testid="field" readonly={readonly()} />);
  const offers = () => shows.get("field").getAttribute("aria-autocomplete");
  expect(offers()).toBe("list");
  setReadonly(true);
  flush();
  expect(offers()).toBeNull();
  setReadonly(false);
  flush();
  expect(offers()).toBe("list");
});

test("the id of a target is that of its field, and the label and the description follow it", () => {
  using shows = page(() => <TextInput data-testid="field" label="Fruit" description="Pick one" />, {
    given: { id: "fruit" },
  });
  const field = shows.get("field");
  expect(field.id).toBe("fruit");
  expect(shows.host.querySelector("label")?.htmlFor).toBe("fruit");
  expect(field.getAttribute("aria-describedby")).toBe("fruit-description");
});

test("the id of a target takes the place of the id its field has", () => {
  const fields = {
    component: () => <TextInput data-testid="field" id="own" label="Fruit" />,
    element: () => <input data-testid="field" id="own" />,
  };
  for (const field of Object.values(fields)) {
    using shows = page(field, { given: { id: "fruit" } });
    expect(shows.get("field").id).toBe("fruit");
    expect(shows.host.querySelector('[for="own"]')).toBeNull();
  }
});

test("an input component that a function returns has the id and the ref it is given, once", () => {
  const refs: Element[] = [];
  using shows = page(
    () => (given: ComboboxTargetChildProps) => (
      <TextInput
        {...given}
        data-testid="field"
        ref={[...given.ref, (element: HTMLElement) => void refs.push(element)]}
      />
    ),
    { given: { id: "fruit" } },
  );
  const field = shows.get("field");
  expect([field.id, field.getAttribute("aria-haspopup")]).toEqual(["fruit", "listbox"]);
  press(field, "ArrowDown");
  expect(shows.store.getSelectedOptionIndex()).toBe(0);
  expect(refs).toEqual([field]);
});

test("a disabled Combobox whose store is open does not say that it shows a list", () => {
  const [disabled, setDisabled] = createSignal(false);
  using shows = page(() => <input data-testid="field" />, { disabled });
  const field = shows.get("field");
  const says = () => ["aria-expanded", "data-expanded"].map((name) => field.getAttribute(name));
  shows.store.openDropdown();
  flush();
  expect(says()).toEqual(["true", "true"]);
  setDisabled(true);
  flush();
  expect(says()).toEqual(["false", null]);
  expect(field.hasAttribute("aria-controls")).toBe(false);
  expect(shows.store.listId()).toBeNull();
});

test("a virtualized store reads the index its app writes, in the turn of the call it answers", () => {
  const [index, setIndex] = createSignal(0);
  const held: { store?: ComboboxStore } = {};
  function Page() {
    held.store = createVirtualizedCombobox({
      totalOptionsCount: 4,
      getOptionId: (at) => `option-${at}`,
      selectedOptionIndex: index,
      setSelectedOptionIndex: (at) => void setIndex(at),
      onSelectedOptionSubmit: () => {},
    });
    return null;
  }
  using _ = shown(() => <Page />);
  held.store?.selectNextOption();
  expect(held.store?.getSelectedOptionIndex()).toBe(1);
  flush();
  setIndex(0);
  flush();
  expect(held.store?.getSelectedOptionIndex()).toBe(0);
});

test("a class that a theme gives to the arrow of Combobox.Dropdown reaches the arrow", async () => {
  const part = "ComboboxDropdown";
  using page = shown(() => (
    <OsechiProvider theme={{ components: { [part]: { classes: { arrow: "pointer" } } } }}>
      <Combobox store={createCombobox({ defaultOpened: true })} withinPortal={false} withArrow>
        <Combobox.Target>
          <button type="button">Fruit</button>
        </Combobox.Target>
        <Combobox.Dropdown>Apple</Combobox.Dropdown>
      </Combobox>
    </OsechiProvider>
  ));
  await expect
    .poll(() => page.host.querySelector(`.osechi-${part}-arrow`)?.classList)
    .toContain("pointer");
});

function optionsPage() {
  const [names, setNames] = createSignal(["Apple", "Banana", "Cherry"]);
  const held: { store?: ComboboxStore } = {};
  function Page() {
    const store = createCombobox({ defaultOpened: true });
    held.store = store;
    return (
      <Combobox store={store} withinPortal={false}>
        <Combobox.Target>
          <input aria-label="Fruit" />
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options>
            <For each={names()}>
              {(name) => (
                <Combobox.Option active={name === "Apple"} value={name}>
                  {name}
                </Combobox.Option>
              )}
            </For>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  }
  const page = shown(() => <Page />);
  flush();
  if (held.store === undefined) throw new Error("the page has no store");
  return { page, store: held.store, setNames };
}

test("the option that the store has selected is selected no more once it leaves the list", async () => {
  const { page, store, setNames } = optionsPage();
  using _ = page;
  store.selectLastOption();
  flush();
  expect(store.getSelectedOptionIndex()).toBe(2);
  setNames(["Apple", "Banana"]);
  flush();
  await expect.poll(() => store.getSelectedOptionId()).toBeNull();
  expect(store.getSelectedOptionIndex()).toBe(-1);
});

test("an app that asks for the active option as the selected one leaves the list gets the active one", async () => {
  const { page, store, setNames } = optionsPage();
  using _ = page;
  store.selectLastOption();
  flush();
  store.updateSelectedOptionIndex("active");
  setNames(["Apple", "Banana"]);
  flush();
  await expect.poll(() => store.getSelectedOptionId()).toBeNull();
  expect(store.getSelectedOptionIndex()).toBe(0);
});

test("a second Combobox.Options keeps its id on the target once the first has left", () => {
  const [both, setBoth] = createSignal(true);
  const held: { store?: ComboboxStore } = {};
  function Page() {
    const store = createCombobox({ defaultOpened: true });
    held.store = store;
    return (
      <Combobox store={store} withinPortal={false}>
        <Combobox.Target>
          <input aria-label="Fruit" />
        </Combobox.Target>
        <Combobox.Dropdown>
          <Show when={both()}>
            <Combobox.Options id="first" />
          </Show>
          <Combobox.Options id="second" />
        </Combobox.Dropdown>
      </Combobox>
    );
  }
  using _ = shown(() => <Page />);
  flush();
  expect(held.store?.listId()).toBe("second");
  setBoth(false);
  flush();
  expect(held.store?.listId()).toBe("second");
});

test("the class of a target is on the element around its field, and follows the app", () => {
  const [name, setName] = createSignal("first");
  using shows = page(() => <div data-testid="around">{kinds.component("field")}</div>, {
    given: {
      get class() {
        return name();
      },
    },
  });
  const classes = () => [...shows.get("around").classList];
  expect(classes()).toEqual(["first"]);
  expect(shows.get("field").classList).not.toContain("first");
  setName("second");
  flush();
  expect(classes()).toEqual(["second"]);
});

test("an input element offers a completion unless it is read-only", () => {
  const offers = (readonly: boolean) => {
    using shows = page(() => <input data-testid="field" readonly={readonly} />);
    return shows.get("field").getAttribute("aria-autocomplete");
  };
  expect([offers(false), offers(true)]).toEqual(["list", null]);
});

test("the element of a function that takes no props is the target", async () => {
  using shows = page(() => () => kinds.element("field"));
  await isTheOnlyTarget(shows, shows.get("field"));
});

test("an attribute of a target whose name has a handler's name in it reaches the field", () => {
  const iconOnly = { "data-iconOnly": "yes" };
  using shows = page(() => <TextInput data-testid="field" />, { given: iconOnly });
  expect(shows.get("field").getAttribute("data-icononly")).toBe("yes");
});

test("a field that is a target inside a Combobox.DropdownTarget leaves the dropdown by the outer element", async () => {
  using shows = shown(() => {
    const store = createCombobox({ defaultOpened: true });
    return (
      <Combobox store={store} withinPortal={false}>
        <Combobox.DropdownTarget>
          <div data-testid="around" style={{ padding: "60px", width: "400px" }}>
            <Combobox.Target>{kinds.component("field")}</Combobox.Target>
          </div>
        </Combobox.DropdownTarget>
        <Combobox.Dropdown data-testid="dropdown">Fruit</Combobox.Dropdown>
      </Combobox>
    );
  });
  const edgesOf = (name: string) => {
    const { left, right } = shows.get(name).getBoundingClientRect();
    return { left: Math.round(left), right: Math.round(right) };
  };
  await expect.poll(() => edgesOf("dropdown")).toEqual(edgesOf("around"));
  expect(shows.get("dropdown").getBoundingClientRect().top).toBeGreaterThanOrEqual(
    shows.get("around").getBoundingClientRect().bottom,
  );
});
