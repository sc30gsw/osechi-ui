import { createSignal, flush, For } from "solid-js";
import { expect, onTestFinished, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Combobox, createCombobox } = library;

const fruit = ["Apple", "Banana", "Cherry", "Date"] as const;

type Given = {
  readonly options?: Library.ComboboxStoreOptions;
  readonly props?: Partial<Library.ComboboxProps>;
  readonly option?: (name: string) => Partial<Library.ComboboxOptionProps>;
  readonly height?: string;
};

function fruitOnPage({ options, props, option, height }: Given = {}) {
  let store!: Library.ComboboxStore;
  const Page = () => {
    store = createCombobox(options);
    return (
      <Combobox store={store} withinPortal={false} {...props}>
        <Combobox.Target targetType="button">
          <button type="button" data-testid="target" aria-label="Fruit">
            Fruit
          </button>
        </Combobox.Target>
        <Combobox.Dropdown data-testid="dropdown">
          <Combobox.Search data-testid="search" aria-label="Search" />
          <Combobox.Options
            aria-label="Fruit"
            data-testid="options"
            style={{ "max-height": height, "overflow-y": "auto" }}
          >
            {fruit.map((name) => (
              <Combobox.Option value={name} id={name} {...option?.(name)}>
                {name}
              </Combobox.Option>
            ))}
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  };
  const page = shown(() => <Page />);
  const marked = () =>
    [...page.host.querySelectorAll("[data-combobox-selected]")].map(({ id }) => id);
  const now = () => {
    flush();
    return [store.selectedOptionIndex(), store.selectedOptionId(), marked()];
  };
  return { ...page, store, now };
}

const nextTask = () => new Promise((resolve) => setTimeout(resolve));

test("the store opens, closes and toggles once for each call that changes something, and tells what asked", () => {
  const heard: unknown[] = [];
  using page = fruitOnPage({
    options: {
      onOpenedChange: (opened) => heard.push(opened),
      onDropdownOpen: (source) => heard.push(`open by ${source}`),
      onDropdownClose: (source) => heard.push(`close by ${source}`),
    },
  });
  const { store } = page;
  store.closeDropdown();
  store.openDropdown();
  flush();
  store.openDropdown("mouse");
  store.toggleDropdown();
  flush();
  store.toggleDropdown("keyboard");
  flush();
  store.closeDropdown("mouse");
  flush();
  expect(heard).toEqual([
    true,
    "open by unknown",
    false,
    "close by unknown",
    true,
    "open by keyboard",
    false,
    "close by mouse",
  ]);
});

test("with opened given, the store asks the app and leaves the dropdown as the app has it", () => {
  const [opened, setOpened] = createSignal(false);
  const asked = vi.fn();
  using page = fruitOnPage({ options: { opened, onOpenedChange: asked } });
  const { store } = page;
  store.closeDropdown();
  expect(asked).not.toHaveBeenCalled();
  store.openDropdown();
  flush();
  expect([asked.mock.calls, store.isDropdownOpened()]).toEqual([[[true]], false]);
  setOpened(true);
  flush();
  store.openDropdown();
  expect([asked.mock.calls, store.isDropdownOpened()]).toEqual([[[true]], true]);
});

test("selectOption goes round at both ends, marks one option, and marks nothing for a disabled one", () => {
  using page = fruitOnPage({ option: (name) => ({ disabled: name === "Cherry" }) });
  const { store, now } = page;
  expect(now()).toEqual([-1, null, []]);
  expect(store.selectOption(1)).toBe("Banana");
  expect(now()).toEqual([1, "Banana", ["Banana"]]);
  expect(store.selectOption(4)).toBe("Apple");
  expect(now()).toEqual([0, "Apple", ["Apple"]]);
  expect(store.selectOption(-1)).toBe("Date");
  expect(now()).toEqual([3, "Date", ["Date"]]);
  expect(store.selectOption(2)).toBeNull();
  expect(now()).toEqual([2, "Date", ["Date"]]);
  expect(store.selectNextOption()).toBe("Date");
  expect(store.selectPreviousOption()).toBe("Banana");
  store.resetSelectedOption();
  expect(now()).toEqual([-1, null, []]);
});

test("selectActiveOption takes the option with active, and the first one when none has it", () => {
  using active = fruitOnPage({ option: (name) => ({ active: name === "Cherry" }) });
  expect(active.store.selectActiveOption()).toBe("Cherry");
  using none = fruitOnPage();
  expect(none.store.selectActiveOption()).toBe("Apple");
});

test("clickSelectedOption submits the selected option, and nothing while none is", () => {
  const onOptionSubmit = vi.fn();
  using page = fruitOnPage({ props: { onOptionSubmit } });
  const { store } = page;
  store.clickSelectedOption();
  expect(onOptionSubmit).not.toHaveBeenCalled();
  store.selectOption(1);
  store.clickSelectedOption();
  expect(onOptionSubmit.mock.calls.map(([value]) => value)).toEqual(["Banana"]);
  using quiet = fruitOnPage();
  quiet.store.selectOption(1);
  expect(() => quiet.store.clickSelectedOption()).not.toThrow();
});

test("a selected option is scrolled into view, and updateSelectedOptionIndex does it only when asked", async () => {
  using page = fruitOnPage({ options: { defaultOpened: true }, height: "40px" });
  const { store } = page;
  const list = page.get("options");
  await expect.poll(() => list.clientHeight).toBeGreaterThan(0);
  store.selectOption(3);
  expect(list.scrollTop).toBeGreaterThan(0);

  list.scrollTop = 0;
  store.updateSelectedOptionIndex(3);
  store.updateSelectedOptionIndex("selected");
  await nextTask();
  expect(list.scrollTop).toBe(0);

  store.updateSelectedOptionIndex(3, { scrollIntoView: true });
  expect(list.scrollTop).toBeGreaterThan(0);
  list.scrollTop = 0;
  store.updateSelectedOptionIndex("selected", { scrollIntoView: true });
  await expect.poll(() => list.scrollTop).toBeGreaterThan(0);
});

test("updateSelectedOptionIndex takes a number at once, and the index of the option that the app marks later", async () => {
  const [selected, setSelected] = createSignal<string>("Banana");
  using page = fruitOnPage({
    option: (name) => ({
      get selected() {
        return selected() === name;
      },
      active: name === "Cherry",
    }),
  });
  const { store } = page;
  store.updateSelectedOptionIndex(3);
  expect(store.getSelectedOptionIndex()).toBe(3);

  store.updateSelectedOptionIndex(0);
  store.updateSelectedOptionIndex();
  setSelected("Date");
  flush();
  await nextTask();
  expect([store.getSelectedOptionIndex(), store.getSelectedOptionId()]).toEqual([3, "Date"]);

  store.updateSelectedOptionIndex("selected");
  store.updateSelectedOptionIndex("active");
  await nextTask();
  expect(store.getSelectedOptionIndex()).toBe(2);

  store.updateSelectedOptionIndex("active");
  store.updateSelectedOptionIndex("selected", { skipIfPending: true });
  await nextTask();
  expect(store.getSelectedOptionIndex()).toBe(2);
});

test("focusSearchInput and focusTarget give the focus once the page has updated, and nothing once the owner is gone", async () => {
  const outside = document.body.appendChild(document.createElement("input"));
  onTestFinished(() => outside.remove());
  {
    using page = fruitOnPage({ options: { defaultOpened: true } });
    page.store.focusSearchInput();
    await expect.poll(() => document.activeElement).toBe(page.get("search"));
    page.store.focusTarget();
    await expect.poll(() => document.activeElement).toBe(page.get("target"));
    page.store.searchRef(outside);
    page.store.focusSearchInput();
  }
  await nextTask();
  expect(document.activeElement).not.toBe(outside);
});

test.each([
  [true, -1],
  [undefined, 1],
])(
  "resetSelectionOnOptionHover={%s} leaves the index at %i once the pointer comes over an option",
  (resetSelectionOnOptionHover, index) => {
    using page = fruitOnPage({ props: { resetSelectionOnOptionHover } });
    page.store.selectOption(1);
    document
      .getElementById("Cherry")
      ?.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    expect(page.store.getSelectedOptionIndex()).toBe(index);
  },
);

test("Escape in the dropdown closes it by the keyboard, and a press outside by what the store cannot know", async () => {
  const onDropdownClose = vi.fn();
  using page = fruitOnPage({ options: { onDropdownClose } });
  const closes = async (by: () => void) => {
    page.store.openDropdown();
    flush();
    await expect.poll(() => page.get("dropdown").matches(":popover-open")).toBe(true);
    by();
    await expect.poll(() => page.store.isDropdownOpened()).toBe(false);
    await nextTask();
  };
  await closes(() =>
    page
      .get("search")
      .dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }),
      ),
  );
  await closes(() => {
    document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
  });
  expect(onDropdownClose.mock.calls).toEqual([["keyboard"], ["unknown"]]);
});

const roomOf = ({ style }: HTMLElement) => ({
  asked: style.getPropertyValue("--combobox-floating-max-height") !== "",
  limited: [style.maxWidth, style.maxHeight].map((length) => length !== ""),
});

test('floatingHeight="viewport" tells the dropdown its room, and the size middleware limits it or calls apply', async () => {
  const apply = vi.fn();
  for (const [floatingHeight, middlewares, asked, limited] of [
    [undefined, undefined, false, false],
    ["viewport", undefined, true, false],
    ["viewport", { size: false }, true, false],
    ["viewport", { size: true }, true, true],
    ["viewport", { size: { apply } }, true, false],
  ] as const) {
    using page = fruitOnPage({
      options: { defaultOpened: true },
      props: { floatingHeight, middlewares },
    });
    const dropdown = page.get("dropdown");
    await expect.poll(() => dropdown.matches(":popover-open")).toBe(true);
    await expect
      .poll(() => roomOf(dropdown), { message: JSON.stringify([floatingHeight, middlewares]) })
      .toEqual({ asked, limited: [limited, limited] });
  }
  expect(apply).toHaveBeenCalled();
});

test.each([
  [undefined, 10],
  [{ size: { padding: 30 } }, 30],
])(
  'floatingHeight="viewport" keeps the dropdown under a target near the bottom, with middlewares %j %i pixels from the edge',
  async (middlewares, toTheEdge) => {
    using page = fruitOnPage({
      options: { defaultOpened: true },
      props: { floatingHeight: "viewport", middlewares },
    });
    Object.assign(page.host.style, { position: "fixed", bottom: "80px" });
    const dropdown = page.get("dropdown");
    await expect
      .poll(() => {
        const { top } = dropdown.getBoundingClientRect();
        const room = dropdown.style.getPropertyValue("--combobox-floating-max-height");
        return {
          isUnder: top >= page.get("target").getBoundingClientRect().bottom,
          toTheEdge: Math.round(innerHeight - top - Number.parseFloat(room)),
        };
      })
      .toEqual({ isUnder: true, toTheEdge });
  },
);

test.each([
  [undefined, "6px 10px"],
  ["xl", "14px 20px"],
  ["3px", "3px"],
] as const)("size={%j} gives an option a padding of %s", async (size, padding) => {
  using page = fruitOnPage({ options: { defaultOpened: true }, props: { size } });
  await expect.poll(() => page.get("dropdown").matches(":popover-open")).toBe(true);
  expect(getComputedStyle(document.getElementById("Apple") as HTMLElement).padding).toBe(padding);
});

test("once its options are gone, the store selects nothing and names nothing", async () => {
  const [names, setNames] = createSignal<readonly string[]>(["Apple", "Banana"]);
  let store!: Library.ComboboxStore;
  const Page = () => {
    store = createCombobox({ defaultOpened: true });
    return (
      <Combobox store={store} withinPortal={false}>
        <Combobox.Target>
          <input aria-label="Fruit" />
        </Combobox.Target>
        <Combobox.Dropdown>
          <Combobox.Options aria-label="Fruit">
            <For each={names()}>
              {(name) => (
                <Combobox.Option value={name} id={name}>
                  {name}
                </Combobox.Option>
              )}
            </For>
          </Combobox.Options>
        </Combobox.Dropdown>
      </Combobox>
    );
  };
  using _ = shown(() => <Page />);
  const selected = () => [store.getSelectedOptionIndex(), store.getSelectedOptionId()];
  store.selectOption(1);
  store.updateSelectedOptionIndex("active");
  await nextTask();
  expect(store.getSelectedOptionId(), "it is still listed").toBe("Banana");
  setNames(["Apple"]);
  flush();
  store.updateSelectedOptionIndex("active");
  await nextTask();
  expect(selected()).toEqual([-1, null]);
  store.selectOption(0);
  setNames([]);
  flush();
  expect(store.selectOption(0)).toBeNull();
  expect(selected()).toEqual([-1, null]);
});

test("without a field to search in, focusSearchInput leaves the focus where it is", async () => {
  let store!: Library.ComboboxStore;
  const Page = () => {
    store = createCombobox();
    return (
      <Combobox store={store} withinPortal={false}>
        <Combobox.Target>
          <input aria-label="Fruit" data-testid="target" />
        </Combobox.Target>
      </Combobox>
    );
  };
  using page = shown(() => <Page />);
  page.get("target").focus();
  store.focusSearchInput();
  await nextTask();
  expect(document.activeElement).toBe(page.get("target"));
});

test("the keys of a closed dropdown scroll the active option into view once it is open", async () => {
  using page = fruitOnPage({
    height: "40px",
    option: (name) => ({ active: name === "Date" }),
  });
  page.get("target").dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "ArrowDown",
      code: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }),
  );
  await expect.poll(() => page.get("options").scrollTop).toBeGreaterThan(0);
  expect(document.querySelector("[data-combobox-selected='true']")?.id).toBe("Date");
});

test("the store finds a list that is drawn in a shadow root inside another", () => {
  const roots = ["empty", "outer"].map((id) => {
    const host = Object.assign(document.createElement("div"), { id });
    document.body.append(host);
    return host.attachShadow({ mode: "open" });
  });
  const inner = document.createElement("div");
  roots[1].append(inner);
  const target = document.createElement("div");
  inner.attachShadow({ mode: "open" }).append(target);
  try {
    using page = fruitOnPage({
      options: { defaultOpened: true },
      props: { withinPortal: true, portalProps: { target } },
    });
    expect(page.store.selectOption(1)).toBe("Banana");
    expect(target.querySelector("[data-combobox-selected]")?.id).toBe("Banana");
  } finally {
    for (const { host } of roots) host.remove();
  }
});
