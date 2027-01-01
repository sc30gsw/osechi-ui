import { flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Combobox, createCombobox, Modal } = library;

const typedTogetherFor = 500;

function buttonOnPage(
  names: readonly string[],
  {
    target,
    disabled = [],
    ...props
  }: Partial<Omit<Library.ComboboxProps, "disabled">> & {
    target?: Partial<Library.ComboboxTargetProps>;
    disabled?: readonly string[];
  } = {},
) {
  const sources: string[] = [];
  let store!: Library.ComboboxStore;
  const Page = () => {
    store = createCombobox({
      onDropdownOpen: (source) => sources.push(`open by ${source}`),
      onDropdownClose: (source) => sources.push(`close by ${source}`),
    });
    return (
      <Combobox store={store} withinPortal={false} {...props}>
        <Combobox.Target targetType="button" {...target}>
          <button type="button" data-testid="target" aria-label="Fruit">
            Fruit
          </button>
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Fruit">
            {names.map((name) => (
              <Combobox.Option value={name} disabled={disabled.includes(name)}>
                {name}
              </Combobox.Option>
            ))}
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  };
  const page = shown(() => <Page />);
  const press = (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent("keydown", {
      key,
      code: key === " " ? "Space" : key,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    page.get("target").dispatchEvent(event);
    flush();
    return event.defaultPrevented;
  };
  return {
    ...page,
    store,
    sources,
    press,
    chosen: () => names[store.getSelectedOptionIndex()],
  };
}

test("letters on a button open the dropdown and select the option whose text starts with them", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    using page = buttonOnPage(["Apple", "Banana", "Blueberry", "Cherry"]);
    expect(page.press("b")).toBe(true);
    expect(page.sources).toEqual(["open by keyboard"]);
    vi.advanceTimersByTime(0);
    expect(page.chosen()).toBe("Banana");
    page.press("L");
    expect(page.chosen()).toBe("Blueberry");
    page.press("x");
    expect(page.chosen(), "no option starts so").toBe("Blueberry");
  } finally {
    vi.useRealTimers();
  }
});

test("one letter again and again goes through the options that start with it, past a disabled one, and round", async () => {
  using page = buttonOnPage(["Banana", "Apple", "Blueberry", "Blackberry"], {
    disabled: ["Blueberry"],
  });
  const seen: unknown[] = [];
  page.press("b");
  await expect.poll(page.chosen).toBe("Banana");
  for (let times = 0; times < 2; times += 1) {
    page.press("b");
    seen.push(page.chosen());
  }
  expect(seen).toEqual(["Blackberry", "Banana"]);
});

test("letters skip what stands before the first letter of an option, and Space is one of them for half a second", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    using page = buttonOnPage(["Red apple", "  (Red) grape", "Red Banana"]);
    page.store.openDropdown();
    flush();
    for (const key of "red b") page.press(key);
    expect(page.chosen()).toBe("Red Banana");
    vi.advanceTimersByTime(typedTogetherFor);
    for (const key of "red)") page.press(key);
    expect(page.chosen()).toBe("  (Red) grape");
    vi.advanceTimersByTime(typedTogetherFor - 1);
    expect(page.store.isDropdownOpened()).toBe(true);
    vi.advanceTimersByTime(1);
    page.press(" ");
    expect(page.store.isDropdownOpened(), "Space on its own closes").toBe(false);
  } finally {
    vi.useRealTimers();
  }
});

test.each([
  ["by how it starts, not by how it ends", ["Banana", "Apple"], "a", "Apple"],
  ["from the selected one on", ["Red grape", "Red pear", "Red plum"], "re", "Red pear"],
])("an option is found %s", (_, names, typed, found) => {
  using page = buttonOnPage(names);
  page.store.openDropdown();
  flush();
  if (typed.length > 1) page.store.selectOption(0);
  for (const key of typed) page.press(key);
  expect(page.chosen()).toBe(found);
});

test("a sign that an option starts with finds it, whatever spaces stand before it", () => {
  using page = buttonOnPage(["Red pear", "  (Red) grape"]);
  page.store.openDropdown();
  flush();
  for (const key of "(r") page.press(key);
  expect(page.chosen()).toBe("  (Red) grape");
});

test("each letter starts the half second again", () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    using page = buttonOnPage(["Apple", "Blueberry", "Blackberry"]);
    page.store.openDropdown();
    flush();
    for (const key of "bla") {
      page.press(key);
      vi.advanceTimersByTime(typedTogetherFor - 100);
    }
    expect(page.chosen()).toBe("Blackberry");
  } finally {
    vi.useRealTimers();
  }
});

test("Escape closes the dropdown and not the Modal around it, also without the ARIA attributes", async () => {
  const onClose = vi.fn();
  let store!: Library.ComboboxStore;
  const Page = () => {
    store = createCombobox();
    return (
      <Modal opened onClose={onClose} title="Order">
        <Combobox store={store}>
          <Combobox.Target targetType="button" withAriaAttributes={false}>
            <button type="button" data-testid="target">
              Fruit
            </button>
          </Combobox.Target>
          <Combobox.Dropdown>
            <Combobox.Options aria-label="Fruit">
              <Combobox.Option value="Apple">Apple</Combobox.Option>
            </Combobox.Options>
          </Combobox.Dropdown>
        </Combobox>
      </Modal>
    );
  };
  using page = shown(() => <Page />);
  await expect.poll(() => page.find("target")).not.toBeNull();
  page.get("target").focus();
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => store.isDropdownOpened()).toBe(true);
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => store.isDropdownOpened()).toBe(false);
  expect(onClose).not.toHaveBeenCalled();
  await userEvent.keyboard("{Escape}");
  await expect.poll(() => onClose).toHaveBeenCalledOnce();
});

test.each([{ ctrlKey: true }, { metaKey: true }, { altKey: true }, { isComposing: true }])(
  "a letter with %o is left to the page",
  (init) => {
    using page = buttonOnPage(["Apple"]);
    expect(page.press("a", init)).toBe(false);
    expect(page.store.isDropdownOpened()).toBe(false);
  },
);

test("the keys of a button open the dropdown, go to both ends, submit and close, each told as the keyboard", async () => {
  const onOptionSubmit = vi.fn();
  using page = buttonOnPage(["Apple", "Banana", "Cherry"], { onOptionSubmit });
  expect(page.press("Enter")).toBe(true);
  expect(page.press("End")).toBe(true);
  expect(page.chosen()).toBe("Cherry");
  page.press("Home");
  expect(page.chosen()).toBe("Apple");
  expect(page.press("Enter", { keyCode: 229 }), "the Enter that ends a composition").toBe(false);
  expect(onOptionSubmit).not.toHaveBeenCalled();
  page.press("Enter");
  expect(onOptionSubmit.mock.calls.map(([value]) => value)).toEqual(["Apple"]);
  page.press("NumpadEnter");
  expect(onOptionSubmit).toHaveBeenCalledTimes(2);
  expect(page.press("Escape"), "an open dropdown takes Escape").toBe(true);
  expect(page.press("Escape"), "a closed one leaves it to the page").toBe(false);
  page.press(" ");
  page.press(" ");
  page.press("ArrowDown");
  expect(page.sources).toEqual([
    "open by keyboard",
    "close by keyboard",
    "open by keyboard",
    "close by keyboard",
    "open by keyboard",
  ]);
});

test.each<[string, Parameters<typeof buttonOnPage>[1]]>([
  ["readOnly", { readOnly: true }],
  ["withKeyboardNavigation={false}", { target: { withKeyboardNavigation: false } }],
])("with %s the keys open nothing", (_, given) => {
  using page = buttonOnPage(["Apple"], given);
  for (const key of ["Enter", " ", "ArrowDown", "a"]) expect(page.press(key)).toBe(false);
  expect(page.sources).toEqual([]);
});

test("only a field that takes text says that it completes from a list", () => {
  const says = (given: Partial<Library.ComboboxTargetProps> & { readOnly?: boolean }) => {
    using page = buttonOnPage(["Apple"], { target: given });
    return page.get("target").getAttribute("aria-autocomplete");
  };
  expect(says({})).toBeNull();
  expect(says({ targetType: "input" })).toBe("list");
  expect(says({ targetType: "input", readOnly: true })).toBeNull();
  expect(says({ targetType: "input", withExpandedAttribute: false })).toBeNull();
});
