import type { JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { DataGridTable } from "#/src/types.ts";
import type { RowData } from "#/src/internal-table-core.ts";

type GridColumnsProps<Data extends RowData> = {
  readonly columns: ReturnType<DataGridTable<Data>["getVisibleLeafColumns"]>;
};

/** Gives each column its size, but the last, which takes what is left. */
export function GridColumns<Data extends RowData>(props: GridColumnsProps<Data>): JSX.Element {
  return (
    <colgroup>
      <For each={props.columns} keyed={(column) => column.id}>
        {(column, index) => (
          <col
            style={
              index() < props.columns.length - 1 ? { width: `${column().getSize()}px` } : undefined
            }
          />
        )}
      </For>
    </colgroup>
  );
}
