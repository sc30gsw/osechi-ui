import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createDataGrid } from "#/src/index.ts";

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
