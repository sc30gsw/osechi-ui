import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, Loading, Show } from "solid-js";
import { beforeAll, expect, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import type { CascaderOption } from "#/src/index.ts";
import { atRest, heldPartway } from "#/tests/moments.ts";
import { found, optionFieldPage, write } from "#/tests/option-field-page.tsx";
import { linkLibraryStylesheets } from "../../../tests/support/built-libraries.ts";

const { Cascader, DirectionProvider, OsechiProvider } =
  (await import("#/dist/index.js")) as typeof Library;

beforeAll(linkLibraryStylesheets);

const places: readonly CascaderOption[] = [
  {
    value: "asia",
    label: "Asia",
    children: [
      {
        value: "jp",
        label: "Japan",
        children: [
          { value: "tokyo", label: "Tokyo" },
          { value: "osaka", label: "Osaka" },
        ],
      },
      { value: "kr", label: "South Korea", children: [{ value: "seoul", label: "Seoul" }] },
    ],
  },
  {
    value: "europe",
    label: "Europe",
    children: [
      {
        value: "fr",
        label: "France",
        children: [
          { value: "paris", label: "Paris" },
          { value: "lyon", label: "Lyon" },
        ],
      },
      {
        value: "de",
        label: "Germany",
        disabled: true,
        children: [{ value: "berlin", label: "Berlin" }],
      },
    ],
  },
  { value: "moon", label: "Moon" },
];

const tokyo = ["asia", "jp", "tokyo"];

function cascaderPage(view: () => JSX.Element) {
  const page = optionFieldPage(view);
  const lists = () => [...document.querySelectorAll<HTMLElement>('[role="listbox"]')];
  const texts = (within: ParentNode) =>
    [...within.querySelectorAll('[role="option"]')].map(({ textContent }) => textContent);
  const optionNamed = (name: string) =>
    found(
      [...document.querySelectorAll<HTMLElement>('[role="option"]')].find(
        ({ textContent }) => textContent === name,
      ),
    );
  return {
    ...page,
    lists,
    columns: () => lists().map(texts),
    at: optionNamed,
    current: () => {
      const id = page.field().getAttribute("aria-activedescendant");
      return id === null ? undefined : found(document.getElementById(id)).textContent;
    },
    trail: () =>
      [...document.querySelectorAll("[data-in-path]")].map(({ textContent }) => textContent),
  };
}

function moveOver(element: Element, clientX: number, clientY: number) {
  const at = { bubbles: true, clientX, clientY };
  element.dispatchEvent(new MouseEvent("mouseover", at));
  element.dispatchEvent(new MouseEvent("mouseenter", { ...at, bubbles: false }));
  element.dispatchEvent(new MouseEvent("mousemove", at));
}

test("a press opens the next column, and a press on an option without one chooses its path", async () => {
  const onChange = vi.fn();
  const page = cascaderPage(() => (
    <Cascader name="place" data={places} onChange={onChange} closeOnSelect />
  ));
  await userEvent.click(page.field());
  expect(page.columns()).toEqual([["Asia", "Europe", "Moon"]]);
  await userEvent.click(page.at("Asia"));
  await userEvent.click(page.at("Japan"));
  await atRest();
  expect(page.columns()).toEqual([
    ["Asia", "Europe", "Moon"],
    ["Japan", "South Korea"],
    ["Tokyo", "Osaka"],
  ]);
  expect(page.trail()).toEqual(["Asia", "Japan"]);
  expect(onChange).not.toHaveBeenCalled();
  await userEvent.click(page.at("Osaka"));
  await atRest();
  expect(onChange.mock.calls.map(([path]) => path)).toEqual([["asia", "jp", "osaka"]]);
  expect(onChange.mock.calls[0]?.[1].map(({ label }: CascaderOption) => label)).toEqual([
    "Asia",
    "Japan",
    "Osaka",
  ]);
  expect(page.field().value).toBe("Asia / Japan / Osaka");
  expect(page.hidden().value).toBe("asia,jp,osaka");
  expect(page.isOpen()).toBe(false);
});

test("the dropdown stays open after a choice unless allowDeselect is off or closeOnSelect is on", async () => {
  const [settings, setSettings] = createSignal<{
    allowDeselect?: boolean;
    closeOnSelect?: boolean;
  }>({});
  const page = cascaderPage(() => <Cascader data={places} {...settings()} />);
  await userEvent.click(page.field());
  await userEvent.click(page.at("Moon"));
  await atRest();
  expect([page.isOpen(), page.field().value]).toEqual([true, "Moon"]);
  setSettings({ allowDeselect: false });
  await userEvent.click(page.at("Moon"));
  await atRest();
  expect([page.isOpen(), page.field().value]).toEqual([false, "Moon"]);
  setSettings({ allowDeselect: false, closeOnSelect: false });
  await userEvent.click(page.field());
  await userEvent.click(page.at("Moon"));
  await atRest();
  expect([page.isOpen(), page.field().value]).toEqual([true, "Moon"]);
});

test("the chosen option pressed again leaves nothing chosen", async () => {
  const onChange = vi.fn();
  const page = cascaderPage(() => (
    <Cascader data={places} defaultValue={tokyo} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.at("Tokyo"));
  await atRest();
  expect(onChange.mock.calls).toEqual([[null, []]]);
  expect([page.field().value, page.hidden().value]).toEqual(["", ""]);
});

test("a value the app holds stays until the app takes the choice", async () => {
  const onChange = vi.fn();
  const [value, setValue] = createSignal<string[] | null>(tokyo);
  const page = cascaderPage(() => <Cascader data={places} value={value()} onChange={onChange} />);
  await userEvent.click(page.field());
  await userEvent.click(page.at("Osaka"));
  await atRest();
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(page.field().value).toBe("Asia / Japan / Tokyo");
  setValue(["asia", "jp", "osaka"]);
  await atRest();
  expect(page.field().value).toBe("Asia / Japan / Osaka");
  setValue(null);
  await atRest();
  expect(page.field().value).toBe("");
});

test("changeOnSelect chooses an option that has a next column too, and opens it", async () => {
  const onChange = vi.fn();
  const page = cascaderPage(() => (
    <Cascader data={places} changeOnSelect allowDeselect={false} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.at("Asia"));
  await userEvent.click(page.at("Japan"));
  await atRest();
  expect(onChange.mock.calls.map(([path]) => path)).toEqual([["asia"], ["asia", "jp"]]);
  expect([page.isOpen(), page.lists().length]).toEqual([true, 3]);
  expect(page.at("Japan").getAttribute("aria-selected")).toBe("true");
  expect(page.at("Asia").getAttribute("aria-selected")).toBe("false");
});

test("a disabled option is neither opened nor chosen, nor are those below it", async () => {
  const onChange = vi.fn();
  const [flat, setFlat] = createSignal(false);
  const page = cascaderPage(() => (
    <Cascader data={places} withColumns={!flat()} onChange={onChange} />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.at("Europe"));
  page.at("Germany").click();
  await atRest();
  expect(page.lists().length).toBe(2);
  setFlat(true);
  await atRest();
  const berlin = page.at("Europe / Germany / Berlin");
  expect(berlin.getAttribute("aria-disabled")).toBe("true");
  berlin.click();
  await atRest();
  expect(onChange).not.toHaveBeenCalled();
});

test("the keys move in a column, open the next one, go back and choose", async () => {
  const onChange = vi.fn();
  const page = cascaderPage(() => <Cascader data={places} onChange={onChange} closeOnSelect />);
  page.field().focus();
  await userEvent.keyboard("{ArrowDown}");
  await atRest();
  expect([page.isOpen(), page.current()]).toEqual([true, "Asia"]);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{ArrowDown}");
  await atRest();
  expect(page.current()).toBe("Moon");
  await userEvent.keyboard("{Home}{ArrowDown}{ArrowRight}");
  await atRest();
  expect([page.current(), page.trail()]).toEqual(["France", ["Europe"]]);
  await userEvent.keyboard("{ArrowDown}");
  await atRest();
  expect(page.current()).toBe("France");
  await userEvent.keyboard("{ArrowRight}{End}");
  await atRest();
  expect(page.current()).toBe("Lyon");
  await userEvent.keyboard("{ArrowLeft}");
  await atRest();
  expect([page.current(), page.lists().length]).toEqual(["France", 2]);
  await userEvent.keyboard("{ArrowRight}{Enter}");
  await atRest();
  expect(onChange.mock.calls.map(([path]) => path)).toEqual([["europe", "fr", "paris"]]);
  expect(page.isOpen()).toBe(false);
});

test("ArrowUp opens at the last option, and letters find one", async () => {
  const page = cascaderPage(() => <Cascader data={places} />);
  page.field().focus();
  await userEvent.keyboard("{ArrowUp}");
  await atRest();
  expect(page.current()).toBe("Moon");
  await userEvent.keyboard("eu");
  await atRest();
  expect(page.current()).toBe("Europe");
});

test("Space opens the next column, and chooses an option without one", async () => {
  const page = cascaderPage(() => <Cascader data={places} />);
  page.field().focus();
  await userEvent.keyboard("{ArrowDown}");
  await atRest();
  expect(page.current()).toBe("Asia");
  await userEvent.keyboard("[Space]");
  await atRest();
  expect(page.current()).toBe("Japan");
  await userEvent.keyboard("[Space][Space]");
  await atRest();
  expect(page.field().value).toBe("Asia / Japan / Tokyo");
});

test("a pointer that rests over columns the keys opened leaves the option the keys are on", async () => {
  const page = cascaderPage(() => <Cascader data={places} />);
  const pointAt = async (y: number) => {
    await userEvent.hover(document.documentElement, { position: { x: 60, y }, force: true });
    await atRest();
  };
  page.field().focus();
  const under = page.field().getBoundingClientRect().bottom + 70;
  await pointAt(under);
  await userEvent.keyboard("{ArrowDown}");
  await atRest();
  expect(document.elementFromPoint(60, under)?.closest('[role="option"]')).not.toBe(null);
  expect(page.current()).toBe("Asia");
  await pointAt(under + 2);
  await pointAt(under + 4);
  expect(page.current()).toBe(undefined);
});

test("a dropdown opened again starts from the value", async () => {
  const page = cascaderPage(() => <Cascader data={places} defaultValue={tokyo} />);
  await userEvent.click(page.field());
  await userEvent.click(page.at("Europe"));
  await atRest();
  expect(page.trail()).toEqual(["Europe"]);
  await userEvent.keyboard("{Escape}");
  await atRest();
  await userEvent.keyboard("{Enter}");
  await atRest();
  expect([page.trail(), page.current()]).toEqual([["Asia", "Japan"], "Tokyo"]);
});

test("the side arrows change places where the text goes from right to left", async () => {
  const page = cascaderPage(() => (
    <DirectionProvider initialDirection="rtl" detectDirection={false}>
      <Cascader data={places} />
    </DirectionProvider>
  ));
  page.field().focus();
  await userEvent.keyboard("{ArrowLeft}");
  await atRest();
  expect(page.isOpen()).toBe(true);
  await userEvent.keyboard("{ArrowDown}{ArrowLeft}");
  await atRest();
  expect(page.current()).toBe("Japan");
  await userEvent.keyboard("{ArrowRight}");
  await atRest();
  expect(page.current()).toBe("Asia");
});

test("typing lists the paths with the text, and a choice from them opens its columns", async () => {
  const onSearchChange = vi.fn();
  const page = cascaderPage(() => (
    <Cascader
      searchable
      data={places}
      onSearchChange={onSearchChange}
      nothingFoundMessage="Nothing"
    />
  ));
  await userEvent.click(page.field());
  expect(page.columns()).toEqual([["Asia", "Europe", "Moon"]]);
  await userEvent.type(page.field(), "japan");
  await atRest();
  expect(page.columns()).toEqual([["Asia / Japan / Tokyo", "Asia / Japan / Osaka"]]);
  await userEvent.keyboard("{ArrowDown}{ArrowDown}{Enter}");
  await atRest();
  expect(page.field().value).toBe("Asia / Japan / Osaka");
  expect(page.columns().at(-1)).toEqual(["Tokyo", "Osaka"]);
  await userEvent.type(page.field(), "zz");
  await atRest();
  expect(page.columns()).toEqual([[]]);
  expect(document.querySelector(".osechi-Cascader-empty")?.textContent).toBe("Nothing");
  page.field().blur();
  await atRest();
  expect(page.field().value).toBe("Asia / Japan / Osaka");
  expect(onSearchChange.mock.lastCall).toEqual(["Asia / Japan / Osaka"]);
});

test("a field that is typed in keeps Home, End and Space for its text", async () => {
  const page = cascaderPage(() => <Cascader searchable data={places} defaultValue={tokyo} />);
  await userEvent.click(page.field());
  await userEvent.keyboard("{Home}");
  await atRest();
  expect(page.field().selectionStart).toBe(0);
  await userEvent.keyboard("{End} ");
  expect(page.field().value).toBe("Asia / Japan / Tokyo ");
});

test("no more columns than maxDisplayedLevels are shown, and controls show the others", async () => {
  const page = cascaderPage(() => (
    <Cascader data={places} defaultValue={tokyo} maxDisplayedLevels={2} />
  ));
  await userEvent.click(page.field());
  const control = (name: string) =>
    document.querySelector<HTMLElement>(`button[aria-label="${name}"]`);
  expect(page.columns()).toEqual([
    ["Japan", "South Korea"],
    ["Tokyo", "Osaka"],
  ]);
  expect(control("Show next levels")).toBe(null);
  await userEvent.click(found(control("Show previous levels")));
  await atRest();
  expect(page.columns().map(([first]) => first)).toEqual(["Asia", "Japan"]);
  expect(control("Show previous levels")).toBe(null);
  expect(page.isOpen()).toBe(true);
  await userEvent.click(found(control("Show next levels")));
  await atRest();
  expect(page.columns().map(([first]) => first)).toEqual(["Japan", "Tokyo"]);
});

test.each([
  ["ltr", { "Show previous levels": 1, "Show next levels": -1 }],
  ["rtl", { "Show previous levels": -1, "Show next levels": 1 }],
] as const)("each control points towards the levels it shows, in %s", async (dir, turns) => {
  const page = cascaderPage(() => (
    <div dir={dir}>
      <Cascader
        data={places}
        defaultValue={tokyo}
        maxDisplayedLevels={1}
        comboboxProps={{ withinPortal: false }}
      />
    </div>
  ));
  await userEvent.click(page.field());
  await userEvent.click(found(document.querySelector('[aria-label="Show previous levels"]')));
  await atRest();
  const turnOf = (name: string) => {
    const icon = document.querySelector(`[aria-label="${name}"] svg`)?.parentElement;
    return Math.round(new DOMMatrix(getComputedStyle(found(icon)).transform).b);
  };
  expect({
    "Show previous levels": turnOf("Show previous levels"),
    "Show next levels": turnOf("Show next levels"),
  }).toEqual(turns);
});

test("aria-controls names each shown column, and each column has a name", async () => {
  const page = cascaderPage(() => <Cascader label="Place" data={places} defaultValue={tokyo} />);
  await userEvent.click(page.field());
  await atRest();
  expect(page.field().getAttribute("aria-controls")).toBe(
    page
      .lists()
      .map(({ id }) => id)
      .join(" "),
  );
  const [first, ...others] = page.lists();
  expect(
    document.getElementById(found(first).getAttribute("aria-labelledby") ?? "")?.textContent,
  ).toBe("Place");
  expect(others.map((list) => list.getAttribute("aria-label"))).toEqual(["Asia", "Japan"]);
});

test("with expandTrigger hover the pointer opens columns, and leaving them goes back to the value", async () => {
  const page = cascaderPage(() => (
    <Cascader data={places} expandTrigger="hover" safeAreaPolygon={false} />
  ));
  await userEvent.click(page.field());
  moveOver(page.at("Asia"), 10, 10);
  await atRest();
  expect(page.lists().length).toBe(2);
  moveOver(page.at("Europe"), 10, 40);
  await atRest();
  expect(page.columns()[1]).toEqual(["France", "Germany"]);
  found(document.querySelector(".osechi-Cascader-columnsList")).dispatchEvent(
    new MouseEvent("mouseleave", { clientX: 500, clientY: 500 }),
  );
  await atRest();
  expect(page.lists().length).toBe(1);
});

test("a column that appears under a pointer that rests opens nothing", async () => {
  const page = cascaderPage(() => (
    <Cascader data={places} expandTrigger="hover" safeAreaPolygon={false} />
  ));
  await userEvent.click(page.field());
  moveOver(page.at("Asia"), 180, 15);
  await atRest();
  const japan = page.at("Japan");
  const at = { clientX: 180, clientY: 15 };
  japan.dispatchEvent(new MouseEvent("mouseenter", at));
  japan.dispatchEvent(new MouseEvent("mousemove", { ...at, bubbles: true }));
  await atRest();
  expect(page.lists().length).toBe(2);
  japan.dispatchEvent(new MouseEvent("mousemove", { clientX: 181, clientY: 15, bubbles: true }));
  await atRest();
  expect(page.lists().length).toBe(3);
});

test("the next column stays while the pointer goes towards it, unless safeAreaPolygon is off", async () => {
  const [safe, setSafe] = createSignal(true);
  const page = cascaderPage(() => (
    <Cascader data={places} expandTrigger="hover" safeAreaPolygon={safe()} />
  ));
  await userEvent.click(page.field());
  const goTowards = async () => {
    moveOver(page.at("Asia"), 0, 0);
    await atRest();
    const next = found(page.lists()[1]).getBoundingClientRect();
    const europe = page.at("Europe").getBoundingClientRect();
    const [x, y] = [next.left - 30, europe.top];
    page.at("Asia").dispatchEvent(new MouseEvent("mouseleave", { clientX: x, clientY: y }));
    moveOver(page.at("Europe"), x + 8, y + 2);
    await Promise.resolve();
  };
  await goTowards();
  expect(page.columns()[1]).toEqual(["Japan", "South Korea"]);
  await expect.poll(() => page.columns()[1]).toEqual(["France", "Germany"]);
  setSafe(false);
  await goTowards();
  await atRest();
  expect(page.columns()[1]).toEqual(["France", "Germany"]);
});

test("the clear button empties the field and its columns go back to the first", async () => {
  const onClear = vi.fn();
  const onChange = vi.fn();
  const page = cascaderPage(() => (
    <Cascader
      clearable
      data={places}
      defaultValue={tokyo}
      onClear={onClear}
      onChange={onChange}
      clearButtonProps={{ "aria-label": "Clear" }}
    />
  ));
  await userEvent.click(found(page.host.querySelector('[aria-label="Clear"]')));
  await atRest();
  expect([onClear.mock.calls.length, onChange.mock.calls]).toEqual([1, [[null, []]]]);
  expect(page.field().value).toBe("");
  await userEvent.click(page.field());
  expect(page.lists().length).toBe(1);
});

test("readOnly and disabled keep it shut", async () => {
  const [disabled, setDisabled] = createSignal(false);
  const page = cascaderPage(() => (
    <Cascader data={places} readOnly={!disabled()} disabled={disabled()} />
  ));
  await userEvent.click(page.field());
  await userEvent.keyboard("{ArrowDown}{ArrowRight}");
  expect(page.isOpen()).toBe(false);
  setDisabled(true);
  await atRest();
  page.field().click();
  await atRest();
  expect(page.isOpen()).toBe(false);
});

test("formatValue writes the field, and a separator that is not a text is written as / in it", async () => {
  const [format, setFormat] = createSignal(false);
  const page = cascaderPage(() => (
    <Cascader
      withColumns={false}
      data={places}
      defaultValue={tokyo}
      separator={<b>›</b>}
      formatValue={
        format()
          ? ({ options }) => options.map(({ value }) => value.toUpperCase()).join("-")
          : undefined
      }
    />
  ));
  expect(page.field().value).toBe("Asia / Japan / Tokyo");
  setFormat(true);
  await userEvent.click(page.field());
  await atRest();
  expect(page.field().value).toBe("ASIA-JP-TOKYO");
  expect(page.columns()[0]).toContain("Asia › Japan › Tokyo");
});

test("options that arrive late give the value its text", async () => {
  const [arrives, setArrives] = createSignal(false);
  let arrive = () => undefined as void;
  const page = optionFieldPage(() => {
    const data = createMemo(async () => {
      if (!arrives()) return [];
      await new Promise<void>((resolve) => {
        arrive = resolve;
      });
      return places;
    });
    return (
      <Loading fallback="Loading">
        <Cascader data={data()} defaultValue={tokyo} />
      </Loading>
    );
  });
  await atRest();
  expect(page.field().value).toBe("");
  setArrives(true);
  await atRest();
  arrive();
  await atRest();
  expect(page.field().value).toBe("Asia / Japan / Tokyo");
});

test("a choice from the list of whole paths closes the dropdown where closeOnSelect says so, with a next column or without", async () => {
  const page = cascaderPage(() => (
    <Cascader changeOnSelect closeOnSelect withColumns={false} data={places} />
  ));
  await userEvent.click(page.field());
  await userEvent.click(page.at("Asia"));
  await atRest();
  expect(page.field().value).toBe("Asia");
  expect(page.isOpen()).toBe(false);
});

test("an option chosen from the search is the last one of its columns", async () => {
  const page = cascaderPage(() => (
    <Cascader searchable changeOnSelect closeOnSelect={false} data={places} />
  ));
  await userEvent.type(page.field(), "asia");
  await userEvent.click(page.at("Asia"));
  await atRest();
  expect(page.columns()).toEqual([["Asia", "Europe", "Moon"]]);
});

test("a text the browser fills in chooses only an option that a press could choose", async () => {
  const onChange = vi.fn();
  const page = cascaderPage(() => <Cascader searchable data={places} onChange={onChange} />);
  await write(page.field(), "Asia");
  expect(onChange).not.toHaveBeenCalled();
  await write(page.field(), "Asia / Japan / Tokyo");
  expect(onChange.mock.lastCall?.[0]).toEqual(tokyo);
});

test("typing asks formatValue for no path but that of the value", async () => {
  const formatValue = vi.fn(({ value }: Library.CascaderFormatValueInput) => value.join("-"));
  const page = cascaderPage(() => (
    <Cascader searchable data={places} defaultValue={tokyo} formatValue={formatValue} />
  ));
  await userEvent.fill(page.field(), "se");
  await atRest();
  expect(page.columns()).toEqual([["Asia / South Korea / Seoul"]]);
  expect(formatValue.mock.calls.filter(([{ value }]) => value.join() !== tokyo.join())).toEqual([]);
});

test("a label that is an element shows in each path it is in", async () => {
  const [flag, setFlag] = createSignal(true);
  const page = cascaderPage(() => {
    const children = [{ value: "Japan" }, { value: "India" }];
    const data = [
      { value: "one", label: <b>One</b>, children },
      {
        value: "two",
        label: (
          <Show when={flag()}>
            <i>Two</i>
          </Show>
        ),
        children,
      },
      {
        value: "three",
        label: (
          <>
            Three
            <Show when={flag()}>
              <i>New</i>
            </Show>
          </>
        ),
        children,
      },
    ];
    return <Cascader data={data} withColumns={false} />;
  });
  await userEvent.click(page.field());
  const paths = () => page.columns().flat();
  expect(paths().slice(0, 4)).toEqual(["One / Japan", "One / India", "Two / Japan", "Two / India"]);
  expect(paths().slice(4)).toEqual(["ThreeNew / Japan", "ThreeNew / India"]);
  setFlag(false);
  await atRest();
  expect(paths().slice(0, 4)).toEqual(["One / Japan", "One / India", "two / Japan", "two / India"]);
  expect(paths().slice(4)).toEqual(["Three / Japan", "Three / India"]);
});

test("a label that a function makes follows its signal in each path", async () => {
  const [name, setName] = createSignal("Asia");
  const [withColumns, setWithColumns] = createSignal(false);
  const page = cascaderPage(() => {
    const label = () => <b>{name()}</b>;
    const data = [{ value: "asia", label, children: [{ value: "Japan" }, { value: "India" }] }];
    return <Cascader data={data} withColumns={withColumns()} />;
  });
  await userEvent.click(page.field());
  setName("Asie");
  await atRest();
  expect(page.columns()).toEqual([["Asie / Japan", "Asie / India"]]);
  setWithColumns(true);
  await atRest();
  expect(page.columns()).toEqual([["Asie"]]);
});

test("the typed text stays while the text of the value changes under an open dropdown", async () => {
  const [separator, setSeparator] = createSignal("/");
  const page = cascaderPage(() => (
    <Cascader searchable data={places} defaultValue={tokyo} separator={separator()} />
  ));
  await userEvent.fill(page.field(), "seo");
  await atRest();
  setSeparator(">");
  await atRest();
  expect(page.field().value).toBe("seo");
  expect(page.columns()).toEqual([["Asia > South Korea > Seoul"]]);
  page.field().blur();
  await atRest();
  expect(page.field().value).toBe("Asia > Japan > Tokyo");
});

test("letters find an option by its label, whatever it renders and whichever columns are shown", async () => {
  const page = cascaderPage(() => (
    <Cascader
      data={places}
      defaultValue={tokyo}
      maxDisplayedLevels={1}
      renderOption={({ label }) => <>A place: {label}</>}
    />
  ));
  await userEvent.click(page.field());
  await userEvent.click(found(document.querySelector('[aria-label="Show previous levels"]')));
  await atRest();
  await userEvent.keyboard("o");
  await atRest();
  expect(page.current()).toBe("A place: Osaka");
});

test("floatingHeight viewport keeps a column in the room the page has", async () => {
  const many = Array.from({ length: 60 }, (_, index) => ({ value: `Room ${index + 1}` }));
  const page = cascaderPage(() => (
    <Cascader
      data={many}
      comboboxProps={{ floatingHeight: "viewport" }}
      wrapperProps={{ style: { position: "fixed", bottom: "160px" } }}
    />
  ));
  await userEvent.click(page.field());
  await atRest();
  const area = found(document.querySelector(".osechi-Cascader-columnScroll"));
  const dropdown = found(document.querySelector(".osechi-Cascader-dropdown"));
  expect(area.getBoundingClientRect().bottom).toBeLessThanOrEqual(
    dropdown.getBoundingClientRect().bottom,
  );
});

const columnsList = () =>
  found(document.querySelector<HTMLElement>(".osechi-Cascader-columnsList"));

const isInView = (column: Element | undefined) => {
  const { left, right } = found(column).getBoundingClientRect();
  const room = columnsList().getBoundingClientRect();
  return left >= room.left - 1 && right <= room.right + 1;
};

test.each(["ltr", "rtl"] as const)(
  "where the page is too narrow for every column, the newest one is in view, %s",
  async (dir) => {
    const { field, at, lists } = cascaderPage(() => (
      <DirectionProvider initialDirection={dir} detectDirection={false}>
        <Cascader
          label="Place"
          data={places}
          defaultValue={tokyo}
          columnWidth={innerWidth * 0.45}
          dir={dir}
        />
      </DirectionProvider>
    ));
    await userEvent.click(field());
    await atRest();
    expect([isInView(lists()[0]), isInView(lists()[2])]).toEqual([false, true]);

    columnsList().scrollLeft = 0;
    at("Europe").click();
    await atRest();
    at("France").click();
    await atRest();
    expect(isInView(lists()[2])).toBe(true);
  },
);

test("on a narrow page the control of the earlier columns shows the one it brings back", async () => {
  const { field, lists } = cascaderPage(() => (
    <Cascader
      label="Place"
      data={places}
      defaultValue={tokyo}
      columnWidth={innerWidth * 0.6}
      maxDisplayedLevels={2}
    />
  ));
  await userEvent.click(field());
  await atRest();
  expect(isInView(lists()[1])).toBe(true);

  found(document.querySelector<HTMLElement>('[data-position="start"]')).click();
  await atRest();
  expect(isInView(lists()[0])).toBe(true);
});

test("on a narrow page the chosen option is in view where a pointer opens the columns", async () => {
  const { field, lists } = cascaderPage(() => (
    <Cascader
      label="Place"
      data={places}
      defaultValue={tokyo}
      columnWidth={innerWidth * 0.45}
      expandTrigger="hover"
    />
  ));
  await userEvent.click(field());
  await atRest();
  expect(isInView(lists()[2])).toBe(true);
});

test("columns the user scrolled stay where they are while the options load again", async () => {
  const [data, setData] = createSignal(places);
  const { field } = cascaderPage(() => (
    <Cascader label="Place" data={data()} defaultValue={tokyo} columnWidth={innerWidth * 0.45} />
  ));
  await userEvent.click(field());
  await atRest();
  columnsList().scrollLeft = 0;

  setData(structuredClone(places));
  await atRest();

  expect(columnsList().scrollLeft).toBe(0);
});

test("the control of the earlier columns shows the one it brings back while the options load again", async () => {
  const [round, setRound] = createSignal(0);
  const { field, lists } = cascaderPage(() => {
    const data = createMemo(async () => {
      if (round() > 0) await new Promise(() => {});
      return places;
    });
    return (
      <Loading fallback="Loading">
        <Cascader
          label="Place"
          data={data()}
          defaultValue={tokyo}
          columnWidth={innerWidth * 0.6}
          maxDisplayedLevels={2}
        />
      </Loading>
    );
  });
  await expect.poll(() => document.querySelector("input")).not.toBeNull();
  await userEvent.click(field());
  await atRest();
  setRound(1);
  await atRest();

  found(document.querySelector<HTMLElement>('[data-position="start"]')).click();
  await atRest();

  expect(isInView(lists()[0])).toBe(true);
});

test("columns the user scrolled stay where they are as the list closes", async () => {
  const { field } = cascaderPage(() => (
    <Cascader
      label="Place"
      data={places}
      defaultValue={tokyo}
      columnWidth={innerWidth * 0.45}
      comboboxProps={{ keepMounted: true, transitionProps: { duration: 200 } }}
    />
  ));
  await userEvent.click(field());
  await atRest();
  const list = columnsList();
  list.scrollLeft = 0;

  await userEvent.keyboard("{Escape}");
  await heldPartway(document);

  expect(list.scrollLeft).toBe(0);
});

test("a column wider than the page shows the start of its options", async () => {
  const { field } = cascaderPage(() => (
    <Cascader label="Place" data={places} columnWidth={innerWidth * 1.2} />
  ));
  await userEvent.click(field());
  await atRest();

  expect(columnsList().scrollLeft).toBe(0);
});

test("the line between two columns follows the theme's scale", async () => {
  const [scale, setScale] = createSignal(1);
  cascaderPage(() => (
    <OsechiProvider theme={{ scale: scale() }}>
      <Cascader data={places} defaultDropdownOpened />
    </OsechiProvider>
  ));
  await atRest();
  const line = () =>
    getComputedStyle(found(document.querySelector(".osechi-Cascader-column"))).borderInlineEndWidth;
  const before = line();
  setScale(2);
  await atRest();
  expect([before, line()]).toEqual(["1px", "2px"]);
});
