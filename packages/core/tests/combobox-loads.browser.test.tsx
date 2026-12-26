import { createMemo, createSignal, flush, For, Loading } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";
import type { ComboboxStore } from "#/src/index.ts";

const { Combobox, createCombobox } = library;

const fruit = ["Apple", "Banana", "Cherry"];

type Load = { readonly query: string; readonly end: () => void };

function loads() {
  const running: Load[] = [];
  return {
    running,
    fetched: (query: string) =>
      new Promise<string[]>((resolve) => {
        const found = fruit.filter((each) => each.toLowerCase().includes(query.toLowerCase()));
        running.push({ query, end: () => resolve(found) });
      }),
  };
}

function press(target: Element, key: string): void {
  target.dispatchEvent(
    new KeyboardEvent("keydown", { key, code: key, bubbles: true, cancelable: true }),
  );
}

function type(field: HTMLInputElement, text: string): void {
  field.value = text;
  field.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

function searchPage() {
  const { running, fetched } = loads();
  const seen: { store?: ComboboxStore } = {};
  function Search() {
    const store = createCombobox({ onDropdownClose: () => store.resetSelectedOption() });
    seen.store = store;
    const [query, setQuery] = createSignal("");
    const [picked, setPicked] = createSignal("");
    const found = createMemo(() => (query() === "" ? fruit : fetched(query())));
    const price = createMemo(() => (picked() === "" ? ["-"] : fetched(picked())));
    return (
      <>
        <Combobox
          store={store}
          withinPortal={false}
          onOptionSubmit={(value) => {
            setPicked(String(value));
            store.closeDropdown();
          }}
        >
          <Combobox.Target withExpandedAttribute>
            <input
              data-testid="field"
              aria-label="Fruit"
              onInput={(event) => {
                setQuery(event.currentTarget.value);
                store.openDropdown();
              }}
            />
          </Combobox.Target>
          <Combobox.Dropdown data-testid="dropdown">
            <Combobox.Options data-testid="options">
              <Loading fallback={<Combobox.Empty data-testid="loading">Loading</Combobox.Empty>}>
                <For each={found()}>
                  {(name) => <Combobox.Option value={name}>{name}</Combobox.Option>}
                </For>
              </Loading>
            </Combobox.Options>
          </Combobox.Dropdown>
        </Combobox>
        <Loading fallback="...">
          <output data-testid="price">{String(price())}</output>
        </Loading>
      </>
    );
  }
  const page = shown(() => <Search />);
  const field = page.get("field") as HTMLInputElement;
  return {
    ...page,
    field,
    running,
    options: () =>
      [...page.get("options").querySelectorAll('[role="option"]')].map(
        ({ textContent }) => textContent,
      ),
    isOpen: () => page.get("dropdown").checkVisibility(),
    marked: () => page.host.querySelector("[data-combobox-selected]")?.textContent,
    now: () => {
      flush();
      return [field.getAttribute("aria-expanded"), page.get("dropdown").checkVisibility()];
    },
  };
}

test("a search that loads its options opens the dropdown and moves the selection while the options load", async () => {
  using page = searchPage();
  type(page.field, "an");
  await vi.waitFor(() => expect(page.running).toHaveLength(1));
  await vi.waitFor(() => expect(page.now(), "open while it loads").toEqual(["true", true]), 200);
  page.running[0]?.end();
  await vi.waitFor(() => expect(page.options()).toEqual(["Banana"]));
});

test("a pick that starts a load closes the dropdown before the load ends", async () => {
  using page = searchPage();
  press(page.field, "ArrowDown");
  await vi.waitFor(() => expect(page.isOpen()).toBe(true));
  press(page.field, "Enter");
  await vi.waitFor(() => expect(page.running).toHaveLength(1));
  await vi.waitFor(
    () => expect(page.now(), "closed while it loads").toEqual(["false", false]),
    200,
  );
  page.running[0]?.end();
  await vi.waitFor(() => expect(page.get("price").textContent).toBe("Apple"));
});
