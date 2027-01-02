import type { ComponentProps, JSX } from "@solidjs/web";
import { For } from "solid-js";
import type { GridAttributes } from "#/src/internal-attributes.ts";
import { CellContent } from "#/src/internal-content.tsx";
import { MadeOnce } from "#/src/internal-made-once.tsx";
import { type ColumnPins, pinAttributes, pinStyle } from "#/src/internal-pinning.ts";
import type { RowOrder } from "#/src/internal-row-order.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import { UtilityCell, type UtilityLook } from "#/src/internal-utility-cell.tsx";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridRow } from "#/src/types.ts";

type Look = Pick<ComponentProps<"tr">, "class" | "style">;

type RowsProps<Data extends RowData> = {
  readonly attributes: GridAttributes<Data>;
  readonly fallback?: JSX.Element;
  readonly firstIndex: number;
  readonly highlightsHovered: boolean | undefined;
  readonly look: UtilityLook;
  readonly numberOf: (index: number) => number | undefined;
  readonly order: RowOrder<Data>;
  readonly part: (name: "td" | "tr", own?: () => Look) => Look;
  readonly pins: ColumnPins;
  readonly pinsHoldWidths: boolean;
  readonly rows: readonly DataGridRow<Data>[];
  readonly section?: "top" | "bottom";
  readonly isStriped: (index: number) => boolean;
  readonly withBuffer: boolean;
};

export function Rows<Data extends RowData>(props: RowsProps<Data>): JSX.Element {
  return (
    <For each={props.rows} keyed={(row) => row.id} fallback={props.fallback}>
      {(row, index) => (
        <MadeOnce make={() => props.attributes.ofRow(row)}>
          {(ofRow) => (
            <tr
              {...props.part("tr", () => ({
                class: ofRow.given().class,
                style: ofRow.given().style,
              }))}
              {...ofRow.attributes}
              data-pinned={props.section}
              data-over-pinned={props.pins.size > 0 ? "" : undefined}
              data-resize-buffer={props.withBuffer ? "row" : undefined}
              data-row-id={row().id}
              data-row-index={props.firstIndex + index()}
              data-striped={props.isStriped(index()) ? "" : undefined}
              data-hover={props.highlightsHovered ? "" : undefined}
            >
              <For each={row().getVisibleCells()} keyed={(cell) => cell.column.id}>
                {(cell) => (
                  <MadeOnce
                    make={() => ({
                      attributes: props.attributes.ofCell(cell),
                      utility: utilityOf(cell().column),
                    })}
                  >
                    {(ofCell) => (
                      <td
                        {...props.part("td", () => ({
                          style: pinStyle(props.pins.get(cell().column.id), props.pinsHoldWidths),
                        }))}
                        {...ofCell.attributes}
                        {...pinAttributes(props.pins.get(cell().column.id))}
                        data-column-id={cell().column.id}
                        data-utility={ofCell.utility}
                        data-align={cell().column.columnDef.meta?.align}
                      >
                        {ofCell.utility ? (
                          <UtilityCell
                            {...props.look}
                            name={ofCell.utility}
                            order={props.order}
                            row={row()}
                            number={props.numberOf(index())}
                          />
                        ) : (
                          <CellContent cell={cell()} />
                        )}
                      </td>
                    )}
                  </MadeOnce>
                )}
              </For>
            </tr>
          )}
        </MadeOnce>
      )}
    </For>
  );
}
