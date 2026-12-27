import { Badge, Button, Group, Stack } from "@osechi/core";
import {
  createDataGrid,
  createDataGridColumnHelper,
  DataGrid,
  type DataGridProps,
  type DataGridSize,
} from "@osechi/data-grid";
import { argTypesOf } from "virtual:story-controls";
import { createSignal, createStore, For } from "solid-js";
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

export const LinesBetweenTheColumns: Story = { args: { withColumnBorders: true } };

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
    await waitFor(() => expect(viewport).toHaveAttribute("tabindex", "0"));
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
