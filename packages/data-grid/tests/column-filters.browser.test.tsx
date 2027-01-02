import { createDataGridColumnFilter, DataGrid } from "@osechi/data-grid";
import type { JSX } from "@solidjs/web";
import { createSignal, Errored, flush, merge, Show } from "solid-js";
import { expect, test, vi } from "vite-plus/test";
import { page as browser, userEvent } from "vite-plus/test/browser";
import { stringOperators } from "#/src/constants.ts";
import { createDataGridColumnHelper } from "#/src/create-data-grid-column-helper.ts";
import { createDataGrid } from "#/src/create-data-grid.ts";
import type {
  DataGridColumnFilter,
  DataGridColumnFilters,
  DataGridOptions,
  DataGridProps,
} from "#/src/index.ts";
import { numberFilterFn } from "#/src/number-filter-fn.ts";
import { selectFilterFn } from "#/src/select-filter-fn.ts";
import { textFilterFn } from "#/src/text-filter-fn.ts";
import { builtStylesheetLoaded } from "#/tests/support/built-stylesheet.ts";
import { drawn } from "#/tests/support/drawn.ts";

await builtStylesheetLoaded();

type Person = { id: string; name: string; city: string; tags: string[]; paid: boolean };

const column = createDataGridColumnHelper<Person>();
const columns = column.columns([
  column.accessor("name", { header: "Name", filterFn: textFilterFn }),
  column.accessor("city", { header: "City", filterFn: selectFilterFn }),
  column.accessor("tags", { header: "Tags", filterFn: selectFilterFn }),
  column.accessor("paid", {
    header: () => "Paid",
    meta: { label: "Has paid" },
    filterFn: "equals",
  }),
]);
const people: readonly Person[] = [
  { id: "a", name: "Ada", city: "Nara", tags: ["new", "team"], paid: true },
  { id: "b", name: "Bo", city: "Kobe", tags: ["team"], paid: false },
  { id: "c", name: "Cyda", city: "Nara", tags: [], paid: true },
  { id: "d", name: "", city: "Otsu", tags: ["new"], paid: false },
];

function gridOf(
  children: () => JSX.Element,
  options: Partial<DataGridOptions<Person>> = {},
  props: Partial<DataGridProps<Person>> = {},
) {
  const held: { filters: () => unknown } = { filters: () => undefined };
  const page = drawn(() => {
    const store = createDataGrid<Person>(
      merge(
        { columns, data: people, getRowId: ({ id }: Person) => id, withFaceting: true },
        options,
      ),
    );
    held.filters = () => store.columnFilters;
    return (
      <DataGrid<Person> store={store} withScrollArea={false} {...props}>
        <DataGrid.Toolbar>{children()}</DataGrid.Toolbar>
      </DataGrid>
    );
  });
  const rows = () =>
    page
      .all("tbody tr")
      .map(({ dataset }) => dataset.rowId)
      .join("");
  return { ...page, filters: held.filters, rows };
}

const button = (name: string | RegExp) => browser.getByRole("button", { name, exact: true });
const option = (role: "checkbox" | "radio", name: string | RegExp) =>
  browser.getByRole(role, { name });
const isOpen = () => document.querySelector('[role="dialog"]') !== null;

const press = async (target: ReturnType<typeof button>) => {
  await userEvent.click(target);
  flush();
};

test("a text chip filters as the user types, tells how and by what, and its button clears it", async () => {
  const { filters, rows, the } = gridOf(() => <DataGrid.TextFilter column="name" />);
  const chip = the(".osechi-DataGrid-filterChip");
  expect(chip.hasAttribute("data-active")).toBe(false);
  expect(chip.textContent).toBe("Name");

  await press(button("Name"));
  const field = browser.getByRole("textbox", { name: "Value" });
  await expect.element(field).toHaveFocus();
  await userEvent.type(field, "da");
  flush();
  expect(rows()).toBe("ac");
  expect(filters()).toEqual([{ id: "name", value: { operator: "contains", value: "da" } }]);
  expect(chip.textContent).toBe("NameContainsda");
  expect(chip.hasAttribute("data-active")).toBe(true);

  await press(button("Clear Name filter"));
  expect(rows()).toBe("abcd");
  expect(filters()).toEqual([]);
  expect(chip.textContent).toBe("Name");
  await expect.element(button("Name")).toHaveFocus();
});

test("another operator keeps the text, one without a value needs none, and the choice stays", async () => {
  const { filters, rows, the } = gridOf(() => (
    <DataGrid.TextFilter column="name" defaultOperator="startsWith" />
  ));
  await press(button("Name"));
  expect((option("radio", "Starts with").element() as HTMLInputElement).checked).toBe(true);
  await press(option("radio", "Ends with"));
  expect(filters()).toEqual([]);
  await userEvent.type(browser.getByRole("textbox", { name: "Value" }), "a");
  flush();
  expect(filters()).toEqual([{ id: "name", value: { operator: "endsWith", value: "a" } }]);

  await press(option("radio", "Contains"));
  expect(filters()).toEqual([{ id: "name", value: { operator: "contains", value: "a" } }]);

  await press(option("radio", "Is empty"));
  expect(rows()).toBe("d");
  expect(the(".osechi-DataGrid-filterChip").textContent).toBe("NameIs empty");
  await expect.element(browser.getByRole("textbox", { name: "Value" })).toBeDisabled();
  expect(isOpen()).toBe(true);
});

const sized = column.columns([
  column.accessor((person) => person.name.length * 1.5, {
    id: "size",
    header: "Size",
    filterFn: numberFilterFn,
  }),
]);
const numberField = () => browser.getByRole("spinbutton", { name: "Value" });
const numberShown = () => (numberField().element() as HTMLInputElement).value;

test("a number chip filters by each finished number, and an unfinished one waits in the field", async () => {
  const { filters, rows, the } = gridOf(
    () => <DataGrid.NumberFilter column="size" formatValue={(size) => `${size} cm`} />,
    { columns: sized },
  );
  await press(button("Size"));
  await expect.element(numberField()).toHaveFocus();
  await expect.element(numberField()).toHaveAttribute("placeholder", "0 – 6");
  await userEvent.type(numberField(), "4.50");
  flush();
  expect(filters()).toEqual([{ id: "size", value: { operator: "eq", value: 4.5 } }]);
  expect(rows()).toBe("a");
  expect(numberShown()).toBe("4.50");
  expect(the(".osechi-DataGrid-filterChip").textContent).toBe("Size=4.5 cm");

  await press(browser.getByText("≥", { exact: true }));
  expect(rows()).toBe("ac");
  await userEvent.fill(numberField(), "-");
  flush();
  expect(numberShown()).toBe("-");
  expect(rows()).toBe("ac");
  await userEvent.fill(numberField(), "-2");
  flush();
  expect(filters()).toEqual([{ id: "size", value: { operator: "gte", value: -2 } }]);
  await userEvent.fill(numberField(), "");
  flush();
  expect(filters()).toEqual([]);
  expect(rows()).toBe("abcd");
});

test("a number chip shows the filter that the app writes in place of the text that was typed", async () => {
  const [filters, setFilters] = createSignal<DataGridColumnFilters>([]);
  gridOf(() => <DataGrid.NumberFilter column="size" />, {
    columns: sized,
    withFaceting: false,
    get columnFilters() {
      return filters();
    },
    onColumnFiltersChange: setFilters,
  });
  await press(button("Size"));
  await expect.element(numberField()).toHaveAttribute("placeholder", "Value");
  await userEvent.type(numberField(), "4.50");
  flush();
  expect(numberShown()).toBe("4.50");
  setFilters([{ id: "size", value: { operator: "eq", value: 3 } }]);
  flush();
  expect(numberShown()).toBe("3");
  await press(button("Clear Size filter"));
  expect(filters()).toEqual([]);
});

test("a number chip whose operators take no value starts with none chosen, and a press filters", async () => {
  const empty = { label: "Is zero", value: "isZero", valueless: true } as const;
  const { filters, the } = gridOf(
    () => (
      <DataGrid.NumberFilter
        column="size"
        operators={[{ ...empty, filterFn: (row, id) => row.getValue(id) === 0 }]}
      />
    ),
    { columns: sized },
  );
  await press(button("Size"));
  expect((option("radio", "Is zero").element() as HTMLInputElement).checked).toBe(false);
  await press(browser.getByText("Is zero", { exact: true }));
  expect(filters()).toEqual([{ id: "size", value: { operator: "isZero", value: undefined } }]);
  expect(the(".osechi-DataGrid-filterChip").textContent).toBe("SizeIs zero");
});

test("a number chip that gets another column leaves the unfinished number behind", async () => {
  const [id, setId] = createSignal("size");
  gridOf(() => <DataGrid.NumberFilter column={id()} />, {
    columns: [...sized, column.accessor("paid", { header: "Paid", filterFn: numberFilterFn })],
  });
  await press(button("Size"));
  await userEvent.type(numberField(), "-");
  flush();
  expect(numberShown()).toBe("-");
  setId("paid");
  flush();
  expect(numberShown()).toBe("");
});

test("the operators of a text chip are the ones given, and an icon keeps the name", async () => {
  const [contains, equals] = stringOperators;
  const { the } = gridOf(() => (
    <DataGrid.TextFilter
      column="name"
      operators={[{ ...equals, icon: () => <i>=</i> }, contains]}
      placeholder="A name"
    />
  ));
  await press(button("Name"));
  expect(document.querySelectorAll('[role="radiogroup"] input')).toHaveLength(2);
  await userEvent.type(browser.getByRole("textbox", { name: "A name" }), "bo");
  flush();
  expect(the(".osechi-DataGrid-filterChipOperator").textContent).toBe("=Equals");
  await expect.element(option("radio", "Equals")).toBeVisible();
});

test("a select chip offers the values of the column with their counts, and holds several", async () => {
  const { filters, rows, the } = gridOf(() => <DataGrid.SelectFilter column="tags" />);
  await press(button("Tags"));
  const labels = [...document.querySelectorAll('[role="group"][aria-label="Tags"] label')];
  expect(labels.map(({ textContent }) => textContent)).toEqual(["new2", "team2"]);
  await press(option("checkbox", /new/));
  await press(option("checkbox", /team/));
  expect(filters()).toEqual([{ id: "tags", value: ["new", "team"] }]);
  expect(rows()).toBe("abd");
  expect(the(".osechi-DataGrid-filterChipValue").textContent).toBe("new, team");
  await press(option("checkbox", /new/));
  expect(filters()).toEqual([{ id: "tags", value: ["team"] }]);
  await press(option("checkbox", /team/));
  expect(filters()).toEqual([]);
  expect(isOpen()).toBe(true);
});

test("over maxDisplayedValues a select chip tells how many options are chosen", () => {
  const { the } = gridOf(
    () => <DataGrid.SelectFilter column="city" maxDisplayedValues={1} withCounts={false} />,
    {
      tableOptions: { initialState: { columnFilters: [{ id: "city", value: ["Nara", "Kobe"] }] } },
    },
  );
  expect(the(".osechi-DataGrid-filterChipValue").textContent).toBe("2 selected");
});

test("a press on an option of a single select chip closes it, and an arrow key does not", async () => {
  const { filters, rows } = gridOf(() => (
    <DataGrid.SelectFilter
      column="city"
      data={["Kobe", { value: "Nara", label: "Nara city" }]}
      multiple={false}
      withCounts={false}
    />
  ));
  const control = button("City").element();
  await press(button("City"));
  expect(control.isConnected).toBe(true);
  await press(option("radio", "Nara city"));
  expect(filters()).toEqual([{ id: "city", value: "Nara" }]);
  expect(rows()).toBe("ac");
  await expect.poll(isOpen).toBe(false);
  await expect.element(button(/^City/)).toHaveFocus();

  await press(button(/^City/));
  await userEvent.tab();
  option("radio", "Nara city").element().focus();
  await userEvent.keyboard("{ArrowUp}");
  flush();
  expect(filters()).toEqual([{ id: "city", value: "Kobe" }]);
  expect(isOpen()).toBe(true);
});

test("the search of a select chip leaves the options that match, and starts empty each time", async () => {
  gridOf(() => <DataGrid.SelectFilter column="city" searchable />);
  await press(button("City"));
  const search = browser.getByRole("textbox", { name: "Search" });
  await expect.element(search).toHaveFocus();
  await userEvent.type(search, " NA ");
  flush();
  expect(document.querySelectorAll('[role="dialog"] label')).toHaveLength(1);
  await userEvent.type(search, "x");
  flush();
  await expect.element(browser.getByText("Nothing found")).toBeVisible();
  await userEvent.keyboard("{Escape}");
  await expect.poll(isOpen).toBe(false);
  await press(button("City"));
  await expect.element(search).toHaveValue("");
});

test("an option that is chosen stays on the list when no row has it any more", async () => {
  const { rows } = gridOf(() => <DataGrid.SelectFilter column="city" />, {
    data: [],
    tableOptions: { initialState: { columnFilters: [{ id: "city", value: ["Nara"] }] } },
  });
  await press(button(/^City/));
  await press(option("checkbox", /Nara/));
  expect(rows()).toBe("");
  await expect.element(option("checkbox", /Nara/)).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  await expect.poll(isOpen).toBe(false);
  await press(button("City"));
  await expect.element(browser.getByText("Nothing found")).toBeVisible();
});

test("a toggle chip filters by its value while it is pressed", async () => {
  const pressed = vi.fn();
  const { rows } = gridOf(() => [
    <DataGrid.ToggleFilter column="paid" controlProps={{ onClick: pressed }} />,
    <DataGrid.ToggleFilter column="tags" label="New and team" value={["new", "team"]} />,
  ]);
  const paid = button("Has paid");
  await expect.element(paid).toHaveAttribute("aria-pressed", "false");
  await press(paid);
  await expect.element(paid).toHaveAttribute("aria-pressed", "true");
  expect(rows()).toBe("ac");
  expect(pressed).toHaveBeenCalledTimes(1);
  await press(paid);
  expect(rows()).toBe("abcd");
  await press(button("New and team"));
  await expect.element(button("New and team")).toHaveAttribute("aria-pressed", "true");
  expect(rows()).toBe("abd");
});

test("the button that clears the filters shows while a column is filtered, and takes them all away", async () => {
  const { all, filters } = gridOf(
    () => [<DataGrid.ToggleFilter column="paid" />, <DataGrid.ClearFilters />],
    { tableOptions: { initialState: { columnFilters: [{ id: "city", value: "Nara" }] } } },
  );
  await press(button("Has paid"));
  expect(filters()).toHaveLength(2);
  await press(button("Clear filters"));
  expect(filters()).toEqual([]);
  expect(all(".osechi-DataGrid-clearFilters")).toEqual([]);
});

test("a chip alone is a button with what it is given", async () => {
  const [pressed, cleared] = [vi.fn(), vi.fn()];
  const [value, setValue] = createSignal<string | undefined>(undefined);
  const { the, all } = gridOf(() => (
    <DataGrid.FilterChip
      controlProps={{ onClick: pressed }}
      label="Plan"
      operator="Is"
      value={value()}
      onClear={cleared}
    />
  ));
  const chip = the(".osechi-DataGridFilterChip-root");
  expect(chip.textContent).toBe("Plan");
  expect(chip.querySelectorAll("svg")).toHaveLength(1);
  await press(button("Plan"));
  expect(pressed).toHaveBeenCalledTimes(1);
  expect(all("[aria-haspopup]")).toEqual([]);
  setValue("Team");
  flush();
  expect(chip.textContent).toBe("PlanIsTeam");
  await press(button("Clear filter"));
  expect(cleared).toHaveBeenCalledTimes(1);
});

test("a disabled chip takes no press", () => {
  const { all, the } = gridOf(() => <DataGrid.SelectFilter column="city" disabled />, {
    tableOptions: { initialState: { columnFilters: [{ id: "city", value: ["Nara"] }] } },
  });
  expect(all("button").every((each) => (each as HTMLButtonElement).disabled)).toBe(true);
  expect(the(".osechi-DataGrid-filterChip").hasAttribute("data-disabled")).toBe(true);
});

test("labels name what the chips say", async () => {
  gridOf(
    () => <DataGrid.SelectFilter column="city" maxDisplayedValues={0} searchable />,
    { tableOptions: { initialState: { columnFilters: [{ id: "city", value: ["Nara"] }] } } },
    {
      labels: {
        clearColumnFilter: "{column} を消す",
        filterSelectedCount: "{count} 件",
        filterSearchPlaceholder: "探す",
      },
    },
  );
  await expect.element(button("City を消す")).toBeVisible();
  await press(button(/1 件/));
  await expect.element(browser.getByRole("textbox", { name: "探す" })).toBeVisible();
});

test("a control of your own reads and changes the filter of a column", () => {
  const held: { city?: DataGridColumnFilter<string>; paid?: DataGridColumnFilter } = {};
  const Own = () => {
    held.city = createDataGridColumnFilter<string>(() => "city");
    held.paid = createDataGridColumnFilter(() => "paid");
    return <output>{held.city.active ? held.city.value : "any"}</output>;
  };
  const { rows, the } = gridOf(() => <Own />);
  expect(held.city?.label).toBe("City");
  expect(held.paid?.label).toBe("Has paid");
  expect(held.city?.column.id).toBe("city");
  expect(held.city?.getFacetedUniqueValues().map(({ value }) => value)).toEqual([
    "Kobe",
    "Nara",
    "Otsu",
  ]);
  held.city?.setValue("Otsu");
  flush();
  expect(the("output").textContent).toBe("Otsu");
  expect(rows()).toBe("d");
  held.city?.clear();
  flush();
  expect(the("output").textContent).toBe("any");
});

test("a filter of a column that the grid does not have names it", () => {
  const Own = () => <>{createDataGridColumnFilter(() => "none").label}</>;
  const { the } = gridOf(() => (
    <Errored fallback={(thrown) => <output>{String(thrown())}</output>}>
      <Own />
    </Errored>
  ));
  expect(the("output").textContent).toBe('Error: The DataGrid has no column "none".');
});

test("the button of a chip reaches the ref of its props", async () => {
  const given = vi.fn();
  gridOf(() => <DataGrid.TextFilter column="name" controlProps={{ ref: given }} />);
  expect(given).toHaveBeenCalledWith(button("Name").element());
});

test("a handler and an id of the button of a chip leave its popover working and named", async () => {
  const pressed = vi.fn();
  gridOf(() => (
    <DataGrid.TextFilter column="name" controlProps={{ id: "name-chip", onClick: pressed }} />
  ));
  await press(button("Name"));
  expect(pressed).toHaveBeenCalledOnce();
  expect(document.querySelector('[role="dialog"]')?.getAttribute("aria-labelledby")).toBe(
    document.querySelector("#name-chip")?.id,
  );
});

test("a select chip whose popover is disabled does not open", async () => {
  const asked = vi.fn();
  gridOf(() => (
    <DataGrid.SelectFilter column="city" popoverProps={{ disabled: true, onChange: asked }} />
  ));
  await press(button("City"));
  expect(asked).not.toHaveBeenCalled();
  expect(isOpen()).toBe(false);
});

test("an editor that changes what it shows does so while the chip is open", async () => {
  const [isLast, setLast] = createSignal(false);
  gridOf(() => (
    <DataGrid.FilterChip label="Steps">
      <Show when={isLast()} fallback={<i>First</i>}>
        <i>Last</i>
      </Show>
    </DataGrid.FilterChip>
  ));
  await press(button("Steps"));
  setLast(true);
  flush();
  expect(document.querySelector('[role="dialog"]')?.textContent).toBe("Last");
});

test("a chip whose value is a component that shows nothing is not active", () => {
  const [owner, setOwner] = createSignal<string>();
  const { the } = gridOf(() => (
    <DataGrid.FilterChip label="Owner" value={<Show when={owner()}>{owner()}</Show>} />
  ));
  const chip = the(".osechi-DataGrid-filterChip");
  expect(chip.hasAttribute("data-active")).toBe(false);
  setOwner("Ada");
  flush();
  expect(chip.hasAttribute("data-active")).toBe(true);
});

test("an operator without a value is chosen again after a clear", async () => {
  const { filters } = gridOf(() => <DataGrid.TextFilter column="name" />);
  await press(button("Name"));
  await press(option("radio", "Is empty"));
  expect(filters()).toEqual([{ id: "name", value: { operator: "isEmpty", value: undefined } }]);
  await userEvent.keyboard("{Escape}");
  await expect.poll(isOpen).toBe(false);
  await press(button("Clear Name filter"));
  expect(filters()).toEqual([]);
  await press(button("Name"));
  await expect.element(option("radio", "Is empty")).not.toBeChecked();
  await press(option("radio", "Is empty"));
  expect(filters()).toEqual([{ id: "name", value: { operator: "isEmpty", value: undefined } }]);
});

test("a text chip keeps the operator that the app set, also one that it does not list", async () => {
  const { filters, the } = gridOf(
    () => <DataGrid.TextFilter column="name" operators={stringOperators.slice(0, 2)} />,
    {
      tableOptions: {
        initialState: {
          columnFilters: [{ id: "name", value: { operator: "endsWith", value: 5 } }],
        },
      },
    },
  );
  const chip = the(".osechi-DataGrid-filterChip");
  expect(chip.textContent).toContain("endsWith");
  expect(chip.textContent).toContain("5");
  await press(button(/^Name/));
  await userEvent.type(browser.getByRole("textbox"), "a");
  flush();
  expect(filters()).toEqual([{ id: "name", value: { operator: "endsWith", value: "5a" } }]);
});

test("a text chip goes on with its operator after its field was emptied", async () => {
  const { filters } = gridOf(() => <DataGrid.TextFilter column="name" />, {
    tableOptions: {
      initialState: {
        columnFilters: [{ id: "name", value: { operator: "endsWith", value: "a" } }],
      },
    },
  });
  await press(button(/^Name/));
  const field = browser.getByRole("textbox");
  await userEvent.clear(field);
  flush();
  expect(filters()).toEqual([]);
  await userEvent.type(field, "b");
  flush();
  expect(filters()).toEqual([{ id: "name", value: { operator: "endsWith", value: "b" } }]);
});

test("a press on the chosen option of a single select chip closes it", async () => {
  gridOf(() => <DataGrid.SelectFilter column="city" multiple={false} withCounts={false} />);
  await press(button("City"));
  await press(option("radio", "Nara"));
  await expect.poll(isOpen).toBe(false);
  await press(button(/^City/));
  await press(option("radio", "Nara"));
  await expect.poll(isOpen).toBe(false);
});

test("the button that clears every filter gives its focus to a button beside it", async () => {
  gridOf(() => [<DataGrid.ToggleFilter column="paid" value={true} />, <DataGrid.ClearFilters />]);
  await press(button("Has paid"));
  await press(button("Clear filters"));
  await expect.element(button("Has paid")).toHaveFocus();
});

test("after every filter is cleared the focus is on the chip before the button, not on its clear button", async () => {
  gridOf(
    () => [
      <DataGrid.SelectFilter column="city" />,
      <DataGrid.ClearFilters />,
      <button type="button">Export</button>,
    ],
    { tableOptions: { initialState: { columnFilters: [{ id: "city", value: ["Nara"] }] } } },
  );
  await press(button("Clear filters"));
  await expect.element(button("City")).toHaveFocus();
});

test("an open list lets go of the chosen options when its column changes", async () => {
  const [of, setOf] = createSignal("city");
  gridOf(() => <DataGrid.SelectFilter column={of()} />, {
    tableOptions: { initialState: { columnFilters: [{ id: "city", value: ["Nara"] }] } },
  });
  await press(button(/^City.+Nara/));
  setOf("tags");
  flush();
  await expect.element(option("checkbox", /team/)).toBeVisible();
  await expect.element(option("checkbox", /Nara/)).not.toBeInTheDocument();
});
