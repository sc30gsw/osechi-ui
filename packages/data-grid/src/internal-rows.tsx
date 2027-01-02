import type { ComponentProps, JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import type { GridAttributes } from "#/src/internal-attributes.ts";
import { CellContent } from "#/src/internal-content.tsx";
import { MadeOnce } from "#/src/internal-made-once.tsx";
import { type ColumnPins, pinAttributes, pinStyle } from "#/src/internal-pinning.ts";
import type { RowOrder } from "#/src/internal-row-order.ts";
import { type Tree, TreeCell } from "#/src/internal-tree-cell.tsx";
import type { RowData } from "#/src/internal-table-core.ts";
import { UtilityCell, type UtilityLook } from "#/src/internal-utility-cell.tsx";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridCell, DataGridExpandedRowPayload, DataGridRow } from "#/src/types.ts";

type Look = Pick<ComponentProps<"tr">, "class" | "style">;

type RowsProps<Data extends RowData> = {
  readonly attributes: GridAttributes<Data>;
  readonly fallback?: JSX.Element;
  readonly firstIndex: number;
  readonly highlightsHovered: boolean | undefined;
  readonly look: UtilityLook;
  readonly panel: ((payload: DataGridExpandedRowPayload<Data>) => JSX.Element) | undefined;
  readonly tree: Tree | undefined;
  readonly numberOf: (index: number) => number | undefined;
  readonly order: RowOrder<Data>;
  readonly part: (
    name: "expandedRow" | "td" | "tr" | "treeGuide" | "treeIndent" | "treeLabel" | "treeToggle",
    own?: () => Look,
  ) => Look;
  readonly pins: ColumnPins;
  readonly pinsHoldWidths: boolean;
  readonly rows: readonly DataGridRow<Data>[];
  readonly section?: "top" | "bottom";
  readonly isStriped: (index: number) => boolean;
  readonly withBuffer: boolean;
};

type RowPartProps<Data extends RowData> = {
  readonly of: RowsProps<Data>;
  readonly row: DataGridRow<Data>;
};

function DataCell<Data extends RowData>(
  props: RowPartProps<Data> & { readonly cell: DataGridCell<Data> },
): JSX.Element {
  return (
    <Show
      when={props.of.tree?.columnId === props.cell.column.id ? props.of.tree : undefined}
      fallback={<CellContent cell={props.cell} />}
    >
      {(tree) => (
        <TreeCell
          labels={props.of.look.labels}
          part={props.of.part}
          row={props.row}
          lastIds={tree().lastIds}
        >
          <CellContent cell={props.cell} />
        </TreeCell>
      )}
    </Show>
  );
}

function PanelRow<Data extends RowData>(
  props: RowPartProps<Data> & {
    readonly panel: (payload: DataGridExpandedRowPayload<Data>) => JSX.Element;
  },
): JSX.Element {
  const utilities = () =>
    props.row.getVisibleCells().filter(({ column }) => utilityOf(column) !== undefined);
  const payload = {
    get row() {
      return props.row;
    },
  };
  return (
    <tr {...props.of.part("tr")} data-expanded-row="" data-pinned={props.of.section}>
      <For each={utilities()} keyed={({ column }) => column.id}>
        {(cell) => {
          const empty = props.of.part("td", () => ({
            style: pinStyle(props.of.pins.get(cell().column.id), props.of.pinsHoldWidths),
          }));
          return (
            <td
              {...empty}
              {...pinAttributes(props.of.pins.get(cell().column.id))}
              data-column-id={cell().column.id}
              data-utility={utilityOf(cell().column)}
            />
          );
        }}
      </For>
      <td
        {...props.of.part("td")}
        colspan={
          props.row.getVisibleCells().length - utilities().length + (props.of.withBuffer ? 1 : 0)
        }
      >
        <div {...props.of.part("expandedRow")}>{props.panel(payload)}</div>
      </td>
    </tr>
  );
}

export function Rows<Data extends RowData>(props: RowsProps<Data>): JSX.Element {
  const panelOf = (row: DataGridRow<Data>) =>
    props.panel && row.getIsExpanded() ? props.panel : undefined;
  return (
    <For each={props.rows} keyed={(row) => row.id} fallback={props.fallback}>
      {(row, index) => (
        <>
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
                data-depth={props.tree ? row().depth : undefined}
                data-expanded={panelOf(row()) ? "" : undefined}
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
                          data-tree-cell={
                            props.tree?.columnId === cell().column.id ? "" : undefined
                          }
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
                            <DataCell of={props} cell={cell()} row={row()} />
                          )}
                        </td>
                      )}
                    </MadeOnce>
                  )}
                </For>
              </tr>
            )}
          </MadeOnce>
          <Show when={panelOf(row())}>
            {(panel) => <PanelRow of={props} panel={panel()} row={row()} />}
          </Show>
        </>
      )}
    </For>
  );
}
