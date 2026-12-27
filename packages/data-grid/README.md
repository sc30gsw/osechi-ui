# @osechi/data-grid

The state of a data grid for Solid 2.0: rows, columns and cells made from your records, which you draw yourself. `src/index.ts` exports every function and type, and each one's doc comment, in `src/<file>.ts` and in your editor, says what it does. This page covers what the doc comments leave out.

## Quickstart

From the repository root, with the Vite+ CLI (`vp`). Without a global `vp`, put `pnpm exec` in front of each command.

```bash
vp install
vp run -r build
```

```tsx
import { createDataGrid, createDataGridColumnHelper } from "@osechi/data-grid";
import { createSignal, For } from "solid-js";

type Part = { id: string; name: string; stock: number };

const column = createDataGridColumnHelper<Part>();
const columns = [column.accessor("name", { header: "Name" }), column.accessor("stock", {})];

function Parts() {
  const [parts, setParts] = createSignal<Part[]>([{ id: "1", name: "Bolt", stock: 4 }]);
  const { table } = createDataGrid({ data: parts, columns, getRowId: (part) => part.id });
  return (
    <For each={table.getRowModel().rows} keyed={(row) => row.id}>
      {(row) => (
        <p>
          {row().getValue<string>("name")}: {row().getValue<number>("stock")}
        </p>
      )}
    </For>
  );
}
```

## Records

Key each list you draw by `row.id`, `cell.column.id` or `header.id`, as above. Then a change of one record writes to its cells and keeps every element.

`row.original` is the record you gave. For records of a store it is a plain copy, so write through the store's own setter.

## Options

The options may be getters, and the table follows what they read. When the records change, the expanded rows and the sorting go back to their start, and the page to the first, only where `autoResetExpanded`, `autoResetPageIndex` or `autoResetSorting` in `tableOptions` is `true`. The selected cells go back unless `autoResetCellSelection` is `false`. `autoResetAll` decides for all four.

`tableOptions.state` takes over each part of the state that it holds. Leave a part out to give it back to the table.

The table does not yet sort, filter, group or page the records itself: `table.getRowModel()` has every record in the order given.
