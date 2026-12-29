import { createComponent, renderToString } from "@solidjs/web";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { createDataGrid } from "#/src/create-data-grid.ts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("createDataGrid gives its rows on the server", () => {
  const html = renderToString(() =>
    createComponent(() => {
      const { table } = createDataGrid({
        data: () => [
          { id: "a", name: "Ada" },
          { id: "b", name: "Bo" },
        ],
        columns: [{ accessorKey: "name" }],
        getRowId: (person) => person.id,
        tableOptions: { initialState: { rowSelection: { b: true } } },
      });
      return table
        .getRowModel()
        .rows.map((row) => `${row.id}:${row.getValue<string>("name")}:${row.getIsSelected()}`)
        .join(" ");
    }, {}),
  );

  expect(html).toBe("a:Ada:false b:Bo:true");
});

test.each(["debugAll", "debugTable"] as const)(
  "%s in tableOptions logs what the table works out",
  (option) => {
    vi.stubEnv("NODE_ENV", "development");
    const log = vi.spyOn(console, "groupCollapsed").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
    vi.spyOn(console, "trace").mockImplementation(() => {});

    renderToString(() =>
      createComponent(() => {
        const { table } = createDataGrid({
          data: [{ name: "Ada" }],
          columns: [{ accessorKey: "name" }],
          tableOptions: { [option]: true },
        });
        return String(table.getHeaderGroups().length);
      }, {}),
    );

    expect(log.mock.calls.flat().join(" ")).toContain("table.getHeaderGroups");
  },
);
