import { createSignal, flush } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";

const { createSelect, Select } = library;

function cityOnPage(
  options: Library.SelectStoreOptions,
  cities: Library.SelectProps["data"] = ["Tokyo", "Osaka"],
) {
  const [data, setData] = createSignal(cities);
  let store!: Library.SelectStore;
  const Page = () => {
    store = createSelect(options);
    return <Select store={store} data={data()} label="City" searchable data-testid="field" />;
  };
  const page = shown(() => <Page />);
  const text = () => page.host.querySelector<HTMLInputElement>("input:not([type=hidden])")?.value;
  return { store, setData, text, [Symbol.dispose]: () => page[Symbol.dispose]() };
}

test("defaultSearchValue is the text of the field until a value is chosen", () => {
  using page = cityOnPage({ defaultSearchValue: "Os" });
  expect([page.text(), page.store.search()]).toEqual(["Os", "Os"]);
  page.store.setValue("Osaka");
  flush();
  expect([page.text(), page.store.getSearch()]).toEqual(["Osaka", "Osaka"]);
});

test("valueOption and getValueOption know an option that data has no longer or not yet, and none without a value", () => {
  using page = cityOnPage({ defaultValue: "Tokyo" });
  const { store, setData, text } = page;
  setData(["Nara"]);
  flush();
  expect(store.valueOption()?.label).toBe("Tokyo");
  store.setValue("kobe", { value: "kobe", label: "Kobe" });
  flush();
  expect(store.getValueOption()?.label).toBe("Kobe");
  store.setValue(null);
  flush();
  expect([store.valueOption(), text()]).toEqual([undefined, ""]);
});

test("setSearch tells a new text once, and resetSearch brings the label of the value back", () => {
  const onSearchChange = vi.fn();
  using page = cityOnPage({ defaultValue: "Tokyo", onSearchChange });
  const { store, text } = page;
  onSearchChange.mockClear();
  store.setSearch("Osa");
  store.setSearch("Osa");
  flush();
  store.setSearch("Osa");
  flush();
  expect([onSearchChange.mock.calls, text()]).toEqual([[["Osa"]], "Osa"]);
  store.resetSearch();
  flush();
  expect(text()).toBe("Tokyo");
});

test("a new label of the value takes the place of a typed text, also while the dropdown is open", () => {
  const named = (label: string) => [{ value: "13", label }];
  using page = cityOnPage({ defaultValue: "13" }, named("Tokyo"));
  const { store, setData, text } = page;
  store.openDropdown();
  store.setSearch("Osa");
  flush();
  expect([store.dropdownOpened(), text()]).toEqual([true, "Osa"]);
  setData(named("東京"));
  flush();
  expect([store.dropdownOpened(), text()]).toEqual([true, "東京"]);
});
