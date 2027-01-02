import {
  Badge,
  Button,
  Code,
  DirectionProvider,
  Group,
  NativeSelect,
  Stack,
  TextInput,
} from "@osechi/core";
import {
  autosizeColumns,
  copyToClipboard,
  createDataGrid,
  createDataGridColumnHelper,
  createDataGridState,
  DataGrid,
  type DataGridColumnDef,
  type DataGridColumnSizing,
  type DataGridOptions,
  type DataGridPagination,
  type DataGridProps,
  type DataGridRowSelection,
  type DataGridSize,
  type DataGridSorting,
  exportToCsv,
  exportToExcel,
  exportToPrint,
  formatCsv,
  selectFilterFn,
} from "@osechi/data-grid";
import { removeLocalStorageValue } from "@osechi/primitives";
import { argTypesOf } from "virtual:story-controls";
import { createSignal, createStore, For, merge, Show } from "solid-js";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import { configuratorOf } from "#/configurator-story.tsx";

type Person = { id: string; name: string; role: string; city: string; balance: number };

const people: readonly Person[] = [
  { id: "1", name: "Aiko Sato", role: "Designer", city: "Osaka", balance: 1240 },
  { id: "2", name: "Ben Carter", role: "Engineer", city: "Leeds", balance: 87 },
  { id: "3", name: "Chidi Okafor", role: "Engineer", city: "Lagos", balance: 15_300 },
  { id: "4", name: "Dana Levi", role: "Writer", city: "Haifa", balance: 640 },
  { id: "5", name: "Elif Kaya", role: "Manager", city: "Izmir", balance: 2210 },
];

const column = createDataGridColumnHelper<Person>();

const columns = column.columns([
  column.accessor("name", { header: "Name", size: 160 }),
  column.accessor("role", { header: "Role", size: 120 }),
  column.accessor("city", { header: "City", size: 110 }),
  column.accessor("balance", { header: "Balance", size: 110, meta: { align: "end" } }),
]);

const sortableColumns = column.columns([
  column.accessor("name", { header: "Name", size: 160, enableSorting: true }),
  column.accessor("role", { header: "Role", size: 120, enableSorting: true }),
  column.accessor("city", { header: "City", size: 110 }),
  column.accessor("balance", {
    header: "Balance",
    size: 110,
    enableSorting: true,
    meta: { align: "end" },
  }),
]);

const meta = {
  component: DataGrid,
  argTypes: argTypesOf(DataGrid),
  render: (args) => (
    <DataGrid<Person> {...(args as DataGridProps<Person>)} data={people} columns={columns} />
  ),
} satisfies ComponentMeta<typeof DataGrid>;

export default meta;

type Story = ComponentStory<typeof meta>;

const shown = (args: DataGridProps, own: DataGridProps<Person>) => (
  <DataGrid<Person> {...(args as DataGridProps<Person>)} data={people} columns={columns} {...own} />
);

const oneForEach = (args: DataGridProps, settings: readonly DataGridProps<Person>[]) => (
  <Stack gap="lg">
    <For each={settings}>{(own) => shown(args, { data: people.slice(0, 3), ...own })}</For>
  </Stack>
);

const ofEachGrid = (canvasElement: Element, read: (grid: Element) => string) =>
  [...canvasElement.querySelectorAll(".osechi-DataGrid-root")].map(read);

const styleOf = (grid: Element, part: string) => getComputedStyle(grid.querySelector(part) ?? grid);

const [secondRow, secondCell] = ["tbody tr:nth-child(2)", "tbody tr:nth-child(2) td"];

export const Configurator: Story = configuratorOf(meta);

export const Default: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual([
      "Name",
      "Role",
      "City",
      "Balance",
    ]);
    await expect(canvas.getAllByRole("row")).toHaveLength(6);
  },
};

const sizes: readonly DataGridSize[] = ["xs", "sm", "md", "lg", "xl"];

export const Sizes: Story = {
  render: (args) => (
    <Stack gap="lg">
      <For each={sizes}>{(size) => shown(args, { size, data: people.slice(0, 2) })}</For>
    </Stack>
  ),
  play: async ({ canvas }) => {
    const heights = canvas
      .getAllByRole("cell", { name: "Ben Carter" })
      .map((cell) => cell.getBoundingClientRect().height);
    await expect(heights).toEqual([28, 32, 36, 44, 52]);
  },
};

export const Striped: Story = {
  args: { striped: "even" },
  play: async ({ canvas }) => {
    const row = canvas.getByRole("cell", { name: "Ben Carter" }).closest("tr");
    await expect(row).toHaveAttribute("data-striped");
  },
};

export const NoLines: Story = { args: { withTableBorder: false, withRowBorders: false } };

export const OwnColours: Story = {
  args: {
    borderColor: "teal.4",
    radius: "md",
    striped: true,
    stripedColor: "teal.1",
    highlightOnHover: true,
    highlightOnHoverColor: "teal.2",
  },
};

export const FillsTheRowUnderThePointer: Story = {
  args: { highlightOnHover: true, onRowClick: fn(), onCellClick: fn() },
  play: async ({ args, canvas }) => {
    await userEvent.click(canvas.getByRole("cell", { name: "Lagos" }));
    await expect(args.onRowClick).toHaveBeenCalledOnce();
    await expect(args.onCellClick).toHaveBeenCalledOnce();
  },
};

export const HeadersOverSeveralColumns: Story = {
  args: { withColumnBorders: true },
  render: (args) =>
    shown(args, {
      columns: column.columns([
        column.accessor("name", { header: "Name", size: 160 }),
        column.group({
          id: "work",
          header: "Work",
          meta: { align: "center" },
          columns: column.columns([
            column.accessor("role", { header: "Role", size: 120 }),
            column.accessor("city", { header: "City", size: 110 }),
          ]),
        }),
        column.accessor("balance", { header: "Balance", size: 110, meta: { align: "end" } }),
      ]),
    }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("columnheader", { name: "Work" })).toHaveAttribute(
      "colspan",
      "2",
    );
  },
};

export const CellsOfYourOwn: Story = {
  render: (args) =>
    shown(args, {
      columns: column.columns([
        column.accessor("name", { header: "Name", size: 160 }),
        column.accessor("role", {
          header: "Role",
          size: 130,
          cell: (cell) => <Badge size="sm">{cell.getValue()}</Badge>,
        }),
        column.accessor("balance", {
          header: "Balance",
          meta: { align: "end" },
          cell: (cell) => `€${cell.getValue().toLocaleString("en")}`,
        }),
      ]),
    }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("cell", { name: "€15,300" })).toBeVisible();
  },
};

export const LongText: Story = {
  args: { textOverflow: "wrap" },
  render: (args) =>
    shown(args, {
      columns: column.columns([
        column.accessor((person) => `${person.name} works as a ${person.role} in ${person.city}`, {
          id: "about",
          header: "About",
          size: 180,
        }),
        column.accessor("balance", { header: "Balance", size: 110 }),
      ]),
    }),
};

export const ScrollsInAHeight: Story = {
  args: { height: 160 },
  render: (args) =>
    shown(args, {
      data: Array.from({ length: 40 }, (_, index) => ({
        id: String(index),
        name: `Person ${index + 1}`,
        role: "Engineer",
        city: "Osaka",
        balance: index * 10,
      })),
    }),
  play: async ({ canvas }) => {
    const viewport = canvas.getByRole("table").closest('[data-slot="scroll-area-viewport"]');
    canvas.getByRole("cell", { name: "Person 1" }).closest("tr")?.focus();
    await userEvent.keyboard("{End}");
    await expect(canvas.getByRole("cell", { name: "Person 40" }).closest("tr")).toHaveFocus();
    await waitFor(() => expect(viewport?.scrollTop).toBeGreaterThan(1000));
  },
};

export const Empty: Story = {
  args: { emptyState: "No people yet" },
  render: (args) => shown(args, { data: [] }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("cell", { name: "No people yet" })).toBeVisible();
  },
};

export const FromAStore: Story = {
  render: (args) => {
    const [data, setData] = createStore<Person[]>(people.map((person) => ({ ...person })));
    const [size, setSize] = createSignal<DataGridSize>("sm");
    const store = createDataGrid<Person>({
      data,
      columns,
      getRowId: (person) => person.id,
      get size() {
        return size();
      },
    });
    const pay = () =>
      setData((draft) => {
        const second = draft[1];
        if (second) second.balance += 100;
      });
    return (
      <Stack>
        <Group>
          <Button onClick={pay}>Pay Ben 100</Button>
          <Button variant="default" onClick={() => setSize("lg")}>
            Larger rows
          </Button>
        </Group>
        <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store} />
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    const row = canvas.getByRole("row", { name: /Ben Carter/ });
    await userEvent.click(canvas.getByRole("button", { name: "Pay Ben 100" }));
    await expect(within(row).getByRole("cell", { name: "187" })).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Larger rows" }));
    await expect(row.getBoundingClientRect().height).toBe(44);
  },
};

export const KeepsRoomForMoreRows: Story = {
  args: { minHeight: 300, scrollAreaProps: { type: "always" } },
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("table").closest(".osechi-DataGrid-root");
    await expect(grid?.getBoundingClientRect().height).toBeGreaterThan(300);
  },
};

export const RowsOfYourOwn: Story = {
  args: {
    getRowProps: (row) => ({ title: `Row ${row.id}` }),
    onRowDoubleClick: fn(),
  },
  play: async ({ args, canvas }) => {
    await userEvent.dblClick(canvas.getByRole("cell", { name: "Lagos" }));
    await expect(args.onRowDoubleClick).toHaveBeenCalledOnce();
    await expect(canvas.getByTitle("Row 2")).toContainElement(
      canvas.getByRole("cell", { name: "Lagos" }),
    );
  },
};

export const RowsByKeyboard: Story = {
  args: { onRowClick: fn() },
  play: async ({ args, canvas }) => {
    const rowOf = (name: string) => canvas.getByRole("cell", { name }).closest("tr");
    rowOf("Aiko Sato")?.focus();
    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    await expect(rowOf("Chidi Okafor")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await expect(args.onRowClick).toHaveBeenCalledOnce();
    await userEvent.keyboard("{End}{ArrowUp}");
    await expect(rowOf("Dana Levi")).toHaveFocus();
  },
};

export const LineAroundTheGrid: Story = {
  render: (args) => oneForEach(args, [{ withTableBorder: true }, { withTableBorder: false }]),
  play: async ({ canvasElement }) => {
    await expect(
      ofEachGrid(canvasElement, (grid) => getComputedStyle(grid).borderTopStyle),
    ).toEqual(["solid", "none"]);
  },
};

export const LinesBetweenTheRows: Story = {
  render: (args) =>
    oneForEach(args, [
      { withRowBorders: true },
      { withRowBorders: "subtle" },
      { withRowBorders: false },
    ]),
  play: async ({ canvasElement }) => {
    const width = (grid: Element) => styleOf(grid, secondCell).borderTopWidth;
    const color = (grid: Element) => styleOf(grid, secondCell).borderTopColor;
    await expect(ofEachGrid(canvasElement, width)).toEqual(["1px", "1px", "0px"]);
    const [full, subtle] = ofEachGrid(canvasElement, color);
    await expect(subtle).not.toBe(full);
  },
};

export const StripesOnOddOrEvenRows: Story = {
  render: (args) =>
    oneForEach(args, [
      { striped: true },
      { striped: "odd" },
      { striped: "even" },
      { striped: false },
    ]),
  play: async ({ canvasElement }) => {
    await expect(
      ofEachGrid(canvasElement, (grid) =>
        [...grid.querySelectorAll("tbody tr")]
          .map((row) => (row.hasAttribute("data-striped") ? "x" : "-"))
          .join(""),
      ),
    ).toEqual(["x-x", "x-x", "-x-", "---"]);
  },
};

export const RowsThatAnswerThePointer: Story = {
  render: (args) => oneForEach(args, [{ highlightOnHover: true }, { highlightOnHover: false }]),
  play: async ({ canvasElement }) => {
    await expect(
      ofEachGrid(canvasElement, (grid) =>
        String(grid.querySelector(secondRow)?.hasAttribute("data-hover")),
      ),
    ).toEqual(["true", "false"]);
  },
};

export const DigitsOfOneWidth: Story = {
  render: (args) => oneForEach(args, [{ tabularNums: true }, { tabularNums: false }]),
  play: async ({ canvasElement }) => {
    await expect(
      ofEachGrid(canvasElement, (grid) => styleOf(grid, secondCell).fontVariantNumeric),
    ).toEqual(["tabular-nums", "normal"]);
  },
};

export const Layouts: Story = {
  render: (args) => oneForEach(args, [{ tableLayout: "fixed" }, { tableLayout: "auto" }]),
  play: async ({ canvasElement }) => {
    await expect(ofEachGrid(canvasElement, (grid) => styleOf(grid, "table").tableLayout)).toEqual([
      "fixed",
      "auto",
    ]);
  },
};

export const TextThatDoesNotFit: Story = {
  render: (args) =>
    oneForEach(args, [
      { textOverflow: "ellipsis" },
      { textOverflow: "wrap" },
      { textOverflow: "clip" },
    ]),
  play: async ({ canvasElement }) => {
    await expect(
      ofEachGrid(
        canvasElement,
        (grid) =>
          `${styleOf(grid, secondCell).whiteSpace} ${styleOf(grid, secondCell).textOverflow}`,
      ),
    ).toEqual(["nowrap ellipsis", "normal ellipsis", "nowrap clip"]);
  },
};

export const Scrollbars: Story = {
  render: (args) => oneForEach(args, [{ withScrollArea: true }, { withScrollArea: false }]),
  play: async ({ canvasElement }) => {
    await expect(
      ofEachGrid(canvasElement, (grid) =>
        String(grid.querySelector(".osechi-ScrollArea-root") !== null),
      ),
    ).toEqual(["true", "false"]);
  },
};

const namesOf = (grid: Element) =>
  [...grid.querySelectorAll("tbody td:first-child")]
    .map((cell) => cell.textContent.split(" ")[0])
    .join(" ");

export const SortsByItsHeaders: Story = {
  render: (args) => shown(args, { columns: sortableColumns }),
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const grid = canvas.getByRole("table");
    await user.click(canvas.getByRole("button", { name: "Role" }));
    await expect(namesOf(grid)).toBe("Aiko Ben Chidi Elif Dana");
    await user.keyboard("{Shift>}");
    await user.click(canvas.getByRole("button", { name: "Balance" }));
    await user.keyboard("{/Shift}");
    await expect(namesOf(grid)).toBe("Aiko Chidi Ben Elif Dana");
    await expect(canvas.getByRole("columnheader", { name: "Balance" })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
  },
};

export const SortedByTheApp: Story = {
  render: (args) => {
    const [sorting, setSorting] = createSignal<DataGridSorting>([{ id: "name", desc: true }]);
    const store = createDataGrid<Person>({
      data: people,
      columns: sortableColumns,
      onSortingChange: setSorting,
      get sorting() {
        return sorting();
      },
    });
    const told = () =>
      sorting()
        .map(({ id, desc }) => `${id} ${desc ? "down" : "up"}`)
        .join(", then ");
    return (
      <Stack>
        <Group>
          <Button onClick={() => setSorting([{ id: "balance", desc: true }])}>Richest first</Button>
          <output aria-label="Sorted by">{told()}</output>
        </Group>
        <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store} />
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("table");
    await expect(namesOf(grid)).toBe("Elif Dana Chidi Ben Aiko");
    await userEvent.click(canvas.getByRole("button", { name: "Richest first" }));
    await expect(namesOf(grid)).toBe("Chidi Elif Aiko Dana Ben");
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await expect(canvas.getByRole("status", { name: "Sorted by" })).toHaveTextContent("name up");
  },
};

export const SortIcons: Story = {
  render: (args) =>
    oneForEach(args, [
      { columns: sortableColumns, sortIndicator: "hover" },
      { columns: sortableColumns, sortIndicator: "always" },
    ]),
  play: async ({ canvasElement }) => {
    await expect(
      ofEachGrid(canvasElement, (grid) => styleOf(grid, ".osechi-DataGrid-sortIcon").opacity),
    ).toEqual(["0", "1"]);
  },
};

export const SortIconPositions: Story = {
  args: { sortIndicator: "always" },
  render: (args) =>
    oneForEach(args, [
      { columns: sortableColumns, sortIndicatorPosition: "trailing" },
      { columns: sortableColumns, sortIndicatorPosition: "inline" },
    ]),
  play: async ({ canvasElement }) => {
    const order = (grid: Element) => {
      const header = grid.querySelector('th[data-column-id="balance"]');
      const left = (part: string) =>
        header?.querySelector(`.osechi-DataGrid-${part}`)?.getBoundingClientRect().left ?? 0;
      return left("sortIcon") > left("headerLabel") ? "label, icon" : "icon, label";
    };
    await expect(ofEachGrid(canvasElement, order)).toEqual(["label, icon", "icon, label"]);
  },
};

export const SortIconsOfYourOwn: Story = {
  args: { sortIndicator: "always", sortedIcon: "▼", unsortedIcon: () => <i>↕</i> },
  render: (args) => shown(args, { columns: sortableColumns }),
  play: async ({ canvas }) => {
    const name = canvas.getByRole("columnheader", { name: "Name" });
    await expect(name).toHaveTextContent("Name↕");
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await expect(name).toHaveTextContent("Name▼");
  },
};

const selecting = (args: DataGridProps, options: Partial<DataGridOptions<Person>> = {}) => {
  const defaults = {
    data: people,
    columns: sortableColumns,
    getRowId: (person: Person) => person.id,
    withRowSelection: true,
  };
  const store = createDataGrid<Person>(merge(defaults, options));
  return <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store} />;
};

const selectedOf = (grid: Element) =>
  [...grid.querySelectorAll("tbody tr[data-selected] td:nth-child(2)")]
    .map((cell) => cell.textContent.split(" ")[0])
    .join(" ");

export const SelectsRowsWithBoxes: Story = {
  render: (args) => selecting(args),
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const grid = canvas.getByRole("table");
    const [ben, , dana] = canvas.getAllByRole("checkbox", { name: "Select row" }).slice(1);
    await user.click(ben);
    await user.keyboard("{Shift>}");
    await user.click(dana);
    await user.keyboard("{/Shift}");
    await expect(selectedOf(grid)).toBe("Ben Chidi Dana");
    const every = canvas.getByRole("checkbox", { name: "Select all rows" });
    await expect(every).toBePartiallyChecked();
    await user.click(every);
    await expect(selectedOf(grid)).toBe("Aiko Ben Chidi Dana Elif");
    await user.click(every);
    await expect(selectedOf(grid)).toBe("");
  },
};

export const SelectsRowsWithAClick: Story = {
  args: { selectOnRowClick: true, highlightOnHover: true },
  render: (args) => selecting(args),
  play: async ({ canvas }) => {
    const user = userEvent.setup();
    const grid = canvas.getByRole("table");
    const press = (name: string) => user.click(canvas.getByRole("cell", { name }));
    await press("Leeds");
    await press("Lagos");
    await expect(selectedOf(grid)).toBe("Chidi");
    await user.keyboard("{Control>}");
    await press("Izmir");
    await user.keyboard("{/Control}");
    await expect(selectedOf(grid)).toBe("Chidi Elif");
    canvas.getByRole("cell", { name: "Osaka" }).closest("tr")?.focus();
    await user.keyboard(" ");
    await expect(selectedOf(grid)).toBe("Aiko Chidi Elif");
  },
};

export const ClicksLeaveTheRowsAlone: Story = {
  args: { selectOnRowClick: false },
  render: (args) => selecting(args),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("cell", { name: "Leeds" }));
    await expect(selectedOf(canvas.getByRole("table"))).toBe("");
  },
};

export const SelectsOneRow: Story = {
  render: (args) => selecting(args, { enableMultiRowSelection: false }),
  play: async ({ canvas }) => {
    const grid = canvas.getByRole("table");
    const [first, second] = canvas.getAllByRole("radio", { name: "Select row" });
    await userEvent.click(first);
    await userEvent.click(second);
    await expect(selectedOf(grid)).toBe("Ben");
    await expect(canvas.queryByRole("checkbox")).toBeNull();
  },
};

export const SomeRowsCannotBeSelected: Story = {
  render: (args) =>
    selecting(args, { enableRowSelection: (row) => row.original.role === "Engineer" }),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all rows" }));
    await expect(selectedOf(canvas.getByRole("table"))).toBe("Ben Chidi");
    const [aiko] = canvas.getAllByRole("checkbox", { name: "Select row" });
    await expect(aiko).toBeDisabled();
  },
};

export const SelectedByTheApp: Story = {
  render: (args) => {
    const [rowSelection, setRowSelection] = createSignal<DataGridRowSelection>({ "2": true });
    const engineers = Object.fromEntries(
      people.filter(({ role }) => role === "Engineer").map(({ id }) => [id, true as const]),
    );
    return (
      <Stack>
        <Group>
          <Button onClick={() => setRowSelection(engineers)}>Select the engineers</Button>
          <output aria-label="Selected">{Object.keys(rowSelection()).join(", ")}</output>
        </Group>
        {selecting(args, {
          onRowSelectionChange: setRowSelection,
          get rowSelection() {
            return rowSelection();
          },
        })}
      </Stack>
    );
  },
  play: async ({ canvas }) => {
    const told = canvas.getByRole("status", { name: "Selected" });
    await expect(told).toHaveTextContent("2");
    await userEvent.click(canvas.getByRole("button", { name: "Select the engineers" }));
    await expect(told).toHaveTextContent("2, 3");
    await userEvent.click(canvas.getAllByRole("checkbox", { name: "Select row" })[0]);
    await expect(told).toHaveTextContent("1, 2, 3");
  },
};

export const RowNumbers: Story = {
  args: { withColumnBorders: "data" },
  render: (args) => selecting(args, { withRowNumbers: true }),
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    const numbers = [...canvasElement.querySelectorAll("tbody .osechi-DataGrid-rowNumber")];
    await expect(numbers.map((number) => number.textContent).join(" ")).toBe("1 2 3 4 5");
  },
};

export const LinesBetweenTheColumns: Story = {
  render: (args) => (
    <Stack gap="lg">
      <For each={[true, "data", false] as const}>
        {(withColumnBorders) =>
          selecting(merge(args, { withColumnBorders }), { withRowNumbers: true })
        }
      </For>
    </Stack>
  ),
  play: async ({ canvasElement }) => {
    const lineAfter = (cell: string) =>
      ofEachGrid(canvasElement, (grid) => styleOf(grid, `${secondRow} ${cell}`).borderRightWidth);
    await expect(lineAfter('[data-utility="select"]')).toEqual(["1px", "0px", "0px"]);
    await expect(lineAfter('[data-column-id="name"]')).toEqual(["1px", "1px", "0px"]);
  },
};

export const SelectionInAnotherLanguage: Story = {
  args: { labels: { selectAll: "Alle Zeilen", selectRow: "Zeile", rowNumber: "Nr" } },
  render: (args) => selecting(args, { withRowNumbers: true }),
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("checkbox", { name: "Alle Zeilen" })).toBeVisible();
    await expect(canvas.getByRole("columnheader", { name: "Nr" })).toBeVisible();
  },
};

export const RoomAroundABox: Story = {
  args: { size: "xl", selectionHitArea: 16 },
  render: (args) => selecting(args),
  play: async ({ canvas }) => {
    const [box] = canvas.getAllByRole("checkbox", { name: "Select row" });
    const { left, top } = box.getBoundingClientRect();
    await expect(document.elementFromPoint(left + 5, top - 12)).toBe(box);
  },
};

const everyone: readonly Person[] = ["", " II", " III"].flatMap((title, turn) =>
  people.map((person) => ({
    ...person,
    id: `${turn * people.length + Number(person.id)}`,
    name: `${person.name}${title}`,
    balance: person.balance + turn * 410,
  })),
);

const paged = (args: DataGridProps, options: Partial<DataGridOptions<Person>>) => {
  const defaults = {
    data: everyone,
    columns: sortableColumns,
    getRowId: (person: Person) => person.id,
    withRowNumbers: true,
  };
  const store = createDataGrid<Person>(merge(defaults, options));
  const place = () => {
    const count = store.table.getPageCount();
    return `Page ${store.pagination.pageIndex + 1}${count === -1 ? "" : ` of ${count}`}`;
  };
  return (
    <Stack>
      <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store} />
      <Group>
        <Button
          size="xs"
          variant="default"
          disabled={!store.table.getCanPreviousPage()}
          onClick={() => store.table.previousPage()}
        >
          Previous
        </Button>
        <output aria-label="Page">{place()}</output>
        <Button
          size="xs"
          variant="default"
          disabled={!store.table.getCanNextPage()}
          onClick={() => store.table.nextPage()}
        >
          Next
        </Button>
      </Group>
    </Stack>
  );
};

const numbersOf = (canvasElement: Element) =>
  [...canvasElement.querySelectorAll("tbody .osechi-DataGrid-rowNumber")]
    .map((number) => number.textContent)
    .join(" ");

export const RowsInPages: Story = {
  render: (args) => paged(args, { pageSize: 6 }),
  play: async ({ canvas, canvasElement }) => {
    const page = canvas.getByRole("status", { name: "Page" });
    const next = canvas.getByRole("button", { name: "Next" });
    await expect(numbersOf(canvasElement)).toBe("1 2 3 4 5 6");
    await userEvent.click(next);
    await userEvent.click(next);
    await expect(page).toHaveTextContent("Page 3 of 3");
    await expect(numbersOf(canvasElement)).toBe("13 14 15");
    await expect(next).toBeDisabled();
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await expect(page).toHaveTextContent("Page 1 of 3");
  },
};

export const ASortLeavesThePage: Story = {
  render: (args) => paged(args, { pageSize: 6, autoResetPageIndex: false }),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await expect(canvas.getByRole("status", { name: "Page" })).toHaveTextContent("Page 2 of 3");
  },
};

export const RowsOnAPage: Story = {
  render: (args) => {
    const [pageSize, setPageSize] = createSignal(3);
    return (
      <Stack>
        <Group>
          <For each={[3, 5]}>
            {(size) => (
              <Button size="xs" onClick={() => setPageSize(size)}>
                {size} rows
              </Button>
            )}
          </For>
        </Group>
        {paged(args, {
          get pageSize() {
            return pageSize();
          },
        })}
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const next = canvas.getByRole("button", { name: "Next" });
    await userEvent.click(next);
    await userEvent.click(next);
    await expect(numbersOf(canvasElement)).toBe("7 8 9");
    await userEvent.click(canvas.getByRole("button", { name: "5 rows" }));
    await expect(numbersOf(canvasElement)).toBe("6 7 8 9 10");
  },
};

export const PageHeldByTheApp: Story = {
  render: (args) => {
    const [pagination, setPagination] = createSignal<DataGridPagination>({
      pageIndex: 1,
      pageSize: 4,
    });
    return (
      <Stack>
        <Button onClick={() => setPagination((page) => ({ ...page, pageIndex: 3 }))}>
          Go to the last page
        </Button>
        {paged(args, {
          onPaginationChange: setPagination,
          get pagination() {
            return pagination();
          },
        })}
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(numbersOf(canvasElement)).toBe("5 6 7 8");
    await userEvent.click(canvas.getByRole("button", { name: "Go to the last page" }));
    await expect(numbersOf(canvasElement)).toBe("13 14 15");
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await expect(numbersOf(canvasElement)).toBe("9 10 11 12");
  },
};

const fromAServer = (args: DataGridProps, counted: { rowCount?: number }) => {
  const [pagination, setPagination] = createSignal<DataGridPagination>({
    pageIndex: 0,
    pageSize: 5,
  });
  return paged(args, {
    data: () => {
      const { pageIndex, pageSize } = pagination();
      return everyone.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);
    },
    manualPagination: true,
    onPaginationChange: setPagination,
    get pagination() {
      return pagination();
    },
    ...counted,
  });
};

export const PagesOfAServer: Story = {
  render: (args) => fromAServer(args, { rowCount: everyone.length }),
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(numbersOf(canvasElement)).toBe("6 7 8 9 10");
    await expect(canvas.getByRole("status", { name: "Page" })).toHaveTextContent("Page 2 of 3");
  },
};

export const PagesOfAnUnknownNumber: Story = {
  render: (args) => fromAServer(args, {}),
  play: async ({ canvas }) => {
    const next = canvas.getByRole("button", { name: "Next" });
    await userEvent.click(next);
    await userEvent.click(next);
    await expect(canvas.getByRole("status", { name: "Page" })).toHaveTextContent("Page 3");
    await expect(next).toBeEnabled();
  },
};

export const SelectsTheRowsOfAPage: Story = {
  render: (args) => paged(args, { pageSize: 4, withRowSelection: true }),
  play: async ({ canvas, canvasElement }) => {
    const every = () => canvas.getByRole("checkbox", { name: "Select all rows" });
    const selected = () => canvasElement.querySelectorAll("tbody tr[data-selected]").length;
    await userEvent.click(every());
    await expect(selected()).toBe(4);
    await userEvent.click(canvas.getByRole("button", { name: "Next" }));
    await expect(selected()).toBe(0);
    await expect(every()).not.toBeChecked();
    await userEvent.click(canvas.getByRole("button", { name: "Previous" }));
    await expect(every()).toBeChecked();
  },
};

const filteredColumns = column.columns([
  column.accessor("name", { header: "Name", size: 160 }),
  column.accessor("role", { header: "Role", size: 120, filterFn: selectFilterFn }),
  column.accessor("city", { header: "City", size: 110 }),
  column.accessor("balance", { header: "Balance", size: 110, meta: { align: "end" } }),
]);

export const FiltersRows: Story = {
  render: (args) => {
    const [search, setSearch] = createSignal("");
    const store = createDataGrid<Person>({
      data: people,
      columns: filteredColumns,
      withFaceting: true,
      onGlobalFilterChange: setSearch,
      get globalFilter() {
        return search();
      },
    });
    const role = () => (store.getColumnFilterValue("role") as string | undefined) ?? "";
    return (
      <Stack gap="sm">
        <Group gap="sm">
          <TextInput
            label="Search"
            value={search()}
            onInput={(event) => setSearch(event.currentTarget.value)}
          />
          <NativeSelect
            label="Role"
            data={[
              ...new Set([
                "",
                role(),
                ...store.getFacetedUniqueValues("role").map(({ value }) => value),
              ]),
            ]
              .toSorted()
              .map((value) => ({ value, label: value || "Every role" }))}
            value={role()}
            onChange={(event) => store.setColumnFilter("role", event.currentTarget.value)}
          />
        </Group>
        <DataGrid<Person>
          {...(args as DataGridProps<Person>)}
          store={store}
          emptyState={({ isFiltered, rowCount }) =>
            isFiltered ? `None of ${rowCount} people match` : "No people yet"
          }
        />
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const rows = () => canvasElement.querySelectorAll("tbody tr").length;
    await userEvent.selectOptions(canvas.getByRole("combobox", { name: "Role" }), "Engineer");
    await expect(rows()).toBe(2);
    await userEvent.type(canvas.getByRole("textbox", { name: "Search" }), "leeds");
    await expect(rows()).toBe(1);
    await userEvent.type(canvas.getByRole("textbox", { name: "Search" }), "x");
    await expect(canvas.getByText("None of 5 people match")).toBeVisible();
    await expect(canvas.getByRole("combobox", { name: "Role" })).toHaveValue("Engineer");
    await userEvent.clear(canvas.getByRole("textbox", { name: "Search" }));
    await expect(rows()).toBe(2);
  },
};

const resizableGrid = (
  args: DataGridProps,
  options: Partial<DataGridOptions<Person>> = {},
  own: DataGridProps<Person> = {},
) => {
  const store = createDataGrid<Person>(
    merge({ data: people, columns, withColumnResizing: true } as DataGridOptions<Person>, options),
  );
  return <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store} {...own} />;
};

export const ColumnResizing: Story = {
  args: { withLastColumnResizing: false },
  render: (args) => resizableGrid(args),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll(".osechi-DataGrid-resizeHandle")).toHaveLength(3);
  },
};

export const ResizeHandles: Story = {
  render: (args) => {
    let root: HTMLDivElement | undefined;
    const store = createDataGrid<Person>({ data: people, columns, withColumnResizing: true });
    return (
      <Stack gap="sm">
        <Group>
          <Button
            size="xs"
            onClick={() => {
              if (root) autosizeColumns(store.table, root);
            }}
          >
            Auto-size columns
          </Button>
        </Group>
        <DataGrid<Person>
          {...(args as DataGridProps<Person>)}
          ref={(element) => {
            root = element;
          }}
          store={store}
          withLastColumnResizing
        />
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvasElement.querySelectorAll(".osechi-DataGrid-resizeHandle")).toHaveLength(4);
    await expect(canvasElement.querySelectorAll("colgroup col")).toHaveLength(5);
    await userEvent.click(canvas.getByRole("button", { name: "Auto-size columns" }));
    await expect(canvasElement.querySelectorAll("table")).toHaveLength(1);
  },
};

export const ColumnResizeMode: Story = {
  render: (args) => (
    <Stack gap="lg">
      {resizableGrid(args, { columnResizeMode: "onEnd" })}
      {resizableGrid(args, { columnResizeMode: "onChange" })}
    </Stack>
  ),
};

const minMaxColumns: readonly DataGridColumnDef<Person>[] = column.columns([
  column.accessor("name", { header: "Name", size: 160, minSize: 100, maxSize: 220 }),
  column.accessor("role", { header: "Role", size: 120, minSize: 80, maxSize: 180 }),
  column.accessor("city", { header: "City", size: 110 }),
  column.accessor("balance", { header: "Balance", size: 110, meta: { align: "end" } }),
]);

export const ColumnSizingMinMax: Story = {
  render: (args) => resizableGrid(args, { columns: minMaxColumns }),
};

export const ColumnSizingControlled: Story = {
  render: (args) => {
    const [sizing, setSizing] = createSignal<DataGridColumnSizing>({ name: 200, role: 140 });
    return (
      <Stack gap="sm">
        <Group>
          <Button size="xs" onClick={() => setSizing({ name: 260, role: 120 })}>
            Widen name
          </Button>
          <Button size="xs" onClick={() => setSizing({})}>
            Reset widths
          </Button>
        </Group>
        {resizableGrid(args, {
          get columnSizing() {
            return sizing();
          },
          onColumnSizingChange: setSizing,
        })}
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const firstWidth = () =>
      (canvasElement.querySelector("colgroup col") as HTMLElement | null)?.style.width;
    await expect(firstWidth()).toBe("200px");
    await userEvent.click(canvas.getByRole("button", { name: "Widen name" }));
    await expect(firstWidth()).toBe("260px");
    await userEvent.click(canvas.getByRole("button", { name: "Reset widths" }));
    await expect(firstWidth()).toBe("160px");
  },
};

const mixedResizableColumns: readonly DataGridColumnDef<Person>[] = column.columns([
  column.accessor("name", { header: "Name", size: 160 }),
  column.accessor("role", { header: "Role", size: 120, enableResizing: false }),
  column.accessor("city", { header: "City", size: 110 }),
  column.accessor("balance", { header: "Balance", size: 110, meta: { align: "end" } }),
]);

export const DisableColumnResizing: Story = {
  render: (args) =>
    resizableGrid(args, {
      columns: mixedResizableColumns,
      withRowSelection: true,
      withRowNumbers: true,
    }),
  play: async ({ canvasElement }) => {
    const handles = [...canvasElement.querySelectorAll("thead th")].map((header) =>
      Boolean(header.querySelector(".osechi-DataGrid-resizeHandle")),
    );
    await expect(handles).toEqual([false, false, true, false, true, false]);
  },
};

const groupedResizableColumns: readonly DataGridColumnDef<Person>[] = column.columns([
  column.accessor("name", { header: "Name", size: 150 }),
  column.group({
    id: "details",
    header: "Details",
    columns: column.columns([
      column.accessor("role", { header: "Role", size: 120 }),
      column.accessor("city", { header: "City", size: 120 }),
    ]),
  }),
  column.accessor("balance", { header: "Balance", size: 110, meta: { align: "end" } }),
]);

export const ResizeHeaderGroup: Story = {
  render: (args) => resizableGrid(args, { columns: groupedResizableColumns }),
  play: async ({ canvasElement }) => {
    await expect(
      canvasElement
        .querySelector("th[data-header-group]")
        ?.querySelector(".osechi-DataGrid-resizeHandle"),
    ).not.toBeNull();
  },
};

export const ColumnResizingRtl: Story = {
  render: (args) => (
    <DirectionProvider initialDirection="rtl" detectDirection={false}>
      {resizableGrid(args)}
    </DirectionProvider>
  ),
};

function OrderedByHand(props: Partial<DataGridProps>) {
  const [shown, setShown] = createSignal<readonly Person[]>(people);
  const store = createDataGrid<Person>({
    data: shown,
    columns,
    getRowId: (person) => person.id,
    onRowOrderChange: setShown,
    withRowNumbers: true,
  });
  return <DataGrid<Person> {...(props as DataGridProps<Person>)} store={store} />;
}

const namesIn = (canvasElement: HTMLElement) =>
  [...canvasElement.querySelectorAll('tbody [data-column-id="name"]')].map(
    (cell) => cell.textContent,
  );

export const RowsInAnOrderOfTheUser: Story = {
  render: (args) => <OrderedByHand {...args} />,
  play: async ({ canvas, canvasElement }) => {
    const [first, second] = namesIn(canvasElement);
    const [handle] = canvas.getAllByRole("button", { name: "Drag to reorder" });
    handle?.focus();
    await userEvent.keyboard("[Space][ArrowDown][Space]");
    await expect(namesIn(canvasElement).slice(0, 2)).toEqual([second, first]);
    await waitFor(() => expect(canvasElement.getAnimations({ subtree: true })).toHaveLength(0));
  },
};

export const ExportsRows: Story = {
  render: (args) => {
    const store = createDataGrid<Person>({
      data: people,
      columns,
      withRowSelection: true,
      tableOptions: { defaultColumn: { enableSorting: true } },
    });
    const [copied, setCopied] = createSignal("Copy");
    const copy = () =>
      copyToClipboard(store.table, { rows: rows() }).then(
        () => setCopied("Copied"),
        () => setCopied("The browser refused the copy"),
      );
    const [onlySelected, setOnlySelected] = createSignal(false);
    const rows = () => (onlySelected() ? "selected" : "all");
    return (
      <Stack gap="sm">
        <Group gap="xs">
          <Button size="xs" onClick={() => exportToCsv(store.table, { rows: rows() })}>
            CSV
          </Button>
          <Button size="xs" onClick={() => exportToExcel(store.table, { rows: rows() })}>
            Excel
          </Button>
          <Button size="xs" onClick={() => exportToPrint(store.table, { rows: rows() })}>
            Print
          </Button>
          <Button size="xs" onClick={copy}>
            {copied()}
          </Button>
          <Button
            size="xs"
            variant="default"
            aria-pressed={onlySelected() ? "true" : "false"}
            onClick={() => setOnlySelected((only) => !only)}
          >
            Only the selected rows
          </Button>
        </Group>
        <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store} />
        <Code block aria-label="The text that goes out">
          {formatCsv(store.table, { rows: rows() })}
        </Code>
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const written = () => canvasElement.querySelector("pre")?.textContent;
    await expect(written()?.split("\n")).toHaveLength(6);
    await userEvent.click(canvas.getByRole("button", { name: "Balance" }));
    await userEvent.click(canvas.getAllByRole("checkbox", { name: "Select row" })[0] as Element);
    await userEvent.click(canvas.getByRole("button", { name: "Only the selected rows" }));
    await expect(written()).toBe("Name,Role,City,Balance\nChidi Okafor,Engineer,Lagos,15300");
  },
};

const rememberedPeople = "storybook-people";

function Remembered(props: Partial<DataGridProps>) {
  const store = createDataGrid<Person>({
    data: people,
    columns: sortableColumns,
    withRowSelection: true,
  });
  createDataGridState({
    store,
    stateStorageKey: rememberedPeople,
    persistedState: ["sorting", "rowSelection"],
  });
  return <DataGrid<Person> {...(props as DataGridProps<Person>)} store={store} />;
}

export const RemembersItsState: Story = {
  loaders: [() => removeLocalStorageValue({ key: rememberedPeople })],
  render: (args) => {
    const [isOpen, setIsOpen] = createSignal(true);
    return (
      <Stack gap="sm" align="flex-start">
        <Button size="xs" onClick={() => setIsOpen((open) => !open)}>
          {isOpen() ? "Take the grid away" : "Bring the grid back"}
        </Button>
        <Show when={isOpen()}>
          <Remembered {...args} />
        </Show>
      </Stack>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await userEvent.click(canvas.getByRole("button", { name: "Name" }));
    await userEvent.click(canvas.getAllByRole("checkbox", { name: "Select row" })[0] as Element);
    await userEvent.click(canvas.getByRole("button", { name: "Take the grid away" }));
    await expect(namesIn(canvasElement)).toEqual([]);
    await userEvent.click(canvas.getByRole("button", { name: "Bring the grid back" }));
    await waitFor(() => expect(namesIn(canvasElement)[0]).toBe("Elif Kaya"));
    await expect(canvas.getAllByRole("checkbox", { name: "Select row" })[0]).toBeChecked();
  },
};

export const HoldsAToolbar: Story = {
  render: (args) => {
    const store = createDataGrid<Person>({
      data: people,
      columns,
      withGlobalFilter: true,
      withRowSelection: true,
    });
    return (
      <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store}>
        <DataGrid.Toolbar>
          <DataGrid.GlobalFilter placeholder="Find a person" />
          <DataGrid.RowCount />
        </DataGrid.Toolbar>
        <DataGrid.SelectionBar>
          <Button size="xs" variant="light">
            Invite
          </Button>
        </DataGrid.SelectionBar>
      </DataGrid>
    );
  },
  play: async ({ canvas, canvasElement }) => {
    const rows = () => canvasElement.querySelectorAll("tbody tr").length;
    const search = canvas.getByRole("textbox", { name: "Find a person" });
    await userEvent.type(search, "leeds");
    await expect(rows()).toBeLessThan(5);
    await userEvent.clear(search);
    await userEvent.click(canvas.getByRole("checkbox", { name: "Select all rows" }));
    await expect(canvas.getByText("5 selected")).toBeVisible();
    await expect(search).not.toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Clear selection" }));
    await expect(search).toBeVisible();
  },
};

const manyPeople: readonly Person[] = Array.from({ length: 24 }, (_, index) => {
  const person = people[index % people.length] as Person;
  return { ...person, id: `${index + 1}`, name: `${person.name} ${index + 1}` };
});

export const StickyHeader: Story = {
  args: { height: 240, stickyHeader: true },
  render: (args) => (
    <DataGrid<Person> {...(args as DataGridProps<Person>)} data={manyPeople} columns={columns} />
  ),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector("[data-scrollarea-viewport]");
    const head = canvasElement.querySelector("thead");
    viewport?.scrollTo({ top: 120 });
    await expect(head?.getBoundingClientRect().top).toBe(viewport?.getBoundingClientRect().top);
  },
};

export const HeaderThatScrollsAway: Story = {
  args: { height: 240, stickyHeader: false },
  render: (args) => (
    <DataGrid<Person> {...(args as DataGridProps<Person>)} data={manyPeople} columns={columns} />
  ),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector("[data-scrollarea-viewport]");
    const head = canvasElement.querySelector("thead");
    viewport?.scrollTo({ top: 120 });
    const top = viewport?.getBoundingClientRect().top ?? Number.NaN;
    await expect(head?.getBoundingClientRect().top).toBe(top - 120);
  },
};

export const StickyHeaderOffset: Story = {
  args: { height: 240, stickyHeader: true, stickyHeaderOffset: 16 },
  render: (args) => (
    <DataGrid<Person> {...(args as DataGridProps<Person>)} data={manyPeople} columns={columns} />
  ),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector("[data-scrollarea-viewport]");
    const head = canvasElement.querySelector("thead");
    viewport?.scrollTo({ top: 120 });
    const top = viewport?.getBoundingClientRect().top ?? Number.NaN;
    await expect(head?.getBoundingClientRect().top).toBe(top + 16);
  },
};

const wideColumns = column.columns([
  column.accessor("name", { header: "Name", size: 160 }),
  column.accessor("role", { header: "Role", size: 220 }),
  column.accessor("city", { header: "City", size: 220 }),
  column.accessor("balance", { header: "Balance", size: 110, meta: { align: "end" } }),
]);

function pinnedGrid(args: Partial<DataGridProps>, options: Partial<DataGridOptions<Person>>) {
  const Grid = () => {
    const own = {
      data: manyPeople,
      columns: wideColumns,
      getRowId: ({ id }: Person) => id,
    };
    const store = createDataGrid<Person>(merge(own, options));
    return <DataGrid<Person> {...(args as DataGridProps<Person>)} store={store} />;
  };
  return (
    <div style={{ width: "26rem" }}>
      <Grid />
    </div>
  );
}

const sideColumns = { start: ["name"], end: ["balance"] };

export const PinsColumns: Story = {
  args: { height: 240, stickyHeader: true, striped: true, highlightOnHover: true },
  render: (args) => pinnedGrid(args, { columnPinning: sideColumns, withRowSelection: true }),
  play: async ({ canvasElement }) => {
    const viewport = canvasElement.querySelector("[data-scrollarea-viewport]");
    const name = canvasElement.querySelector('td[data-column-id="name"]');
    const before = name?.getBoundingClientRect().left;
    viewport?.scrollTo({ left: 120 });
    await expect(name?.getBoundingClientRect().left).toBe(before);
  },
};

export const PinsColumnsRtl: Story = {
  args: { height: 240, stickyHeader: true },
  render: (args) => (
    <DirectionProvider initialDirection="rtl" detectDirection={false}>
      <div dir="rtl">{pinnedGrid(args, { columnPinning: sideColumns })}</div>
    </DirectionProvider>
  ),
};

export const PinsRows: Story = {
  args: { height: 280, stickyHeader: true },
  render: (args) =>
    pinnedGrid(args, { rowPinning: { top: ["3"], bottom: ["5", "9"] }, withRowNumbers: true }),
  play: async ({ canvasElement }) => {
    const pinned = [...canvasElement.querySelectorAll<HTMLElement>("tr[data-pinned]")];
    await expect(pinned.map((row) => row.dataset["rowId"])).toEqual(["3", "5", "9"]);
  },
};

type Division = Person & { divisions?: readonly Division[] };

const divisions: readonly Division[] = [
  {
    id: "asia",
    name: "Asia",
    role: "Region",
    city: "Osaka",
    balance: 1240,
    divisions: [
      { id: "kansai", name: "Kansai", role: "Team", city: "Osaka", balance: 640 },
      { id: "kanto", name: "Kanto", role: "Team", city: "Tokyo", balance: 600 },
    ],
  },
  { id: "europe", name: "Europe", role: "Region", city: "Leeds", balance: 87 },
];

function openableGrid(args: Partial<DataGridProps>, options: Partial<DataGridOptions<Person>>) {
  const Grid = () => {
    const own = { data: people.slice(0, 3), columns, getRowId: ({ id }: Person) => id };
    const store = createDataGrid<Person>(merge(own, options));
    return (
      <DataGrid<Person>
        renderExpandedRow={(open) => <p>More about {open.row.original.name}</p>}
        {...(args as DataGridProps<Person>)}
        store={store}
      />
    );
  };
  return <Grid />;
}

export const RowsThatOpen: Story = {
  args: { expandOnRowClick: true },
  render: (args) => openableGrid(args, { withRowExpansion: true }),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("cell", { name: "Aiko Sato" }));
    await expect(canvas.getByText("More about Aiko Sato")).toBeVisible();
  },
};

export const RowsThatOpenByTheirButton: Story = {
  args: { expandOnRowClick: false },
  render: (args) => openableGrid(args, { withRowExpansion: true }),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("cell", { name: "Ben Carter" }));
    await expect(canvas.queryByText("More about Ben Carter")).toBeNull();
    const [first] = canvas.getAllByRole("button", { name: "Expand row" });
    if (first) await userEvent.click(first);
    await expect(canvas.getByText("More about Aiko Sato")).toBeVisible();
  },
};

const fillOfTheOpenRow = (canvasElement: HTMLElement) =>
  styleOf(canvasElement, "tr[data-expanded]").backgroundColor;

export const TintedOpenRows: Story = {
  args: { withTintedExpandedRows: true },
  render: (args) => openableGrid(args, { expanded: { "2": true } }),
  play: async ({ canvasElement }) => {
    await expect(fillOfTheOpenRow(canvasElement)).not.toBe("rgba(0, 0, 0, 0)");
  },
};

export const PlainOpenRows: Story = {
  args: { withTintedExpandedRows: false },
  render: (args) => openableGrid(args, { expanded: { "2": true } }),
  play: async ({ canvasElement }) => {
    await expect(fillOfTheOpenRow(canvasElement)).toBe("rgba(0, 0, 0, 0)");
  },
};

const divisionTree = {
  data: divisions,
  getSubRows: (division: Person) => (division as Division).divisions,
};

export const Tree: Story = {
  args: { withTreeLines: true },
  render: (args) => openableGrid(args, divisionTree),
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Expand row" }));
    await expect(canvas.getByText("Kansai")).toBeVisible();
    await expect(canvasElement.querySelectorAll("[data-line]")).toHaveLength(2);
  },
};

export const TreeWithoutLines: Story = {
  args: { withTreeLines: false },
  render: (args) => openableGrid(args, { ...divisionTree, expanded: true }),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("Kansai")).toBeVisible();
    await expect(canvasElement.querySelectorAll("[data-line]")).toHaveLength(0);
  },
};
