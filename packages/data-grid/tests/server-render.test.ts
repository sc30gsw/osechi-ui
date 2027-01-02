import { createComponent, renderToStream, renderToString } from "@solidjs/web";
import { createMemo, Loading } from "solid-js";
import { afterEach, expect, test, vi } from "vite-plus/test";
import { createDataGrid } from "#/src/create-data-grid.ts";

const { DataGrid } = await import("#/dist/DataGrid.jsx");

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

test("a grid whose columns can be resized has a handle in its first markup, and no guide", () => {
  const Grid = () => {
    const store = createDataGrid<{ name: string; age: number }>({
      data: [{ name: "Ada", age: 36 }],
      columns: [{ accessorKey: "name" }, { accessorKey: "age" }],
      withColumnResizing: true,
    });
    return createComponent(DataGrid<{ name: string; age: number }>, { store });
  };
  const html = renderToString(() => createComponent(Grid, {}));
  expect(html.match(/osechi-DataGrid-resizeHandle/g)).toHaveLength(1);
  expect(html).not.toContain("osechi-DataGrid-resizeGuide");
});

test("the page around a grid is sent before the grid's records have loaded", async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const Grid = () => {
    const data = createMemo(async () => {
      await promise;
      return [{ name: "Ada" }];
    });
    const store = createDataGrid<{ name: string }>({ data, columns: [{ accessorKey: "name" }] });
    return createComponent(DataGrid<{ name: string }>, { store });
  };
  const chunks: string[] = [];
  const stream = renderToStream(() =>
    createComponent(Loading, {
      fallback: "Waiting for the records",
      get children() {
        return createComponent(Grid, {});
      },
    }),
  );
  const ended = new Promise<void>((end) => {
    Reflect.apply(Reflect.get(stream, "pipe"), stream, [
      { write: (chunk: string) => chunks.push(chunk), end },
    ]);
  });
  await expect.poll(() => chunks.join("")).toContain("Waiting for the records");
  expect(chunks.join("")).not.toContain("Ada");
  resolve();
  await ended;
  expect(chunks.join("")).toContain("Ada");
});

test("the server names the popover of a closed chip and leaves its content to the browser", () => {
  const made = vi.fn(() => "Ada");
  const html = renderToString(() =>
    createComponent(DataGrid, {
      data: [{ name: "Ada" }],
      columns: [{ accessorKey: "name" }],
      get children() {
        return createComponent(DataGrid.Toolbar, {
          get children() {
            return createComponent(DataGrid.FilterChip, {
              label: "Owner",
              get children() {
                return createComponent(made, {});
              },
            });
          },
        });
      },
    }),
  );

  expect(html).toContain('aria-haspopup="dialog"');
  expect(made).not.toHaveBeenCalled();
});
