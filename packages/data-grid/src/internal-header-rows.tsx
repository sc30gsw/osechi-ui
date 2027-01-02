import type { ComponentProps, JSX } from "@solidjs/web";
import { For, Show } from "solid-js";
import { headerAttributes } from "#/src/internal-header.ts";
import { HeaderCell, HeaderFiller } from "#/src/internal-header-cell.tsx";
import { type createColumnResize, resizableLeaves } from "#/src/internal-column-resize.ts";
import {
  type ColumnPins,
  pinAttributes,
  type headerRowsOf,
  pinOfHeader,
  pinStyle,
} from "#/src/internal-pinning.ts";
import { ResizeHandle } from "#/src/internal-resize-handle.tsx";
import type { RowData } from "#/src/internal-table-core.ts";
import { UtilityHeader, type UtilityLook } from "#/src/internal-utility-cell.tsx";
import { utilityOf } from "#/src/internal-utility-columns.ts";
import type { DataGridHeader } from "#/src/types.ts";

type HeaderRowsProps<Data extends RowData> = {
  readonly groups: ReturnType<typeof headerRowsOf<Data>>;
  readonly icons: ComponentProps<typeof HeaderCell>["icons"];
  readonly look: UtilityLook;
  readonly part: (
    name: "headerCell" | "headerLabel" | "resizeHandle" | "sortIcon" | "th",
    own?: () => Pick<ComponentProps<"th">, "class" | "style">,
  ) => Pick<ComponentProps<"div">, "class" | "style">;
  readonly pins: ColumnPins;
  readonly pinsHoldWidths: boolean;
  readonly resize: ReturnType<typeof createColumnResize<Data>>;
  readonly resizesLast: boolean;
  readonly withBuffer: boolean;
  readonly onFit: (header: DataGridHeader<Data>) => void;
};

export function HeaderRows<Data extends RowData>(props: HeaderRowsProps<Data>): JSX.Element {
  return (
    <For each={props.groups} keyed={(group) => group.id}>
      {(group) => (
        <tr>
          <For each={group().headers} keyed={({ key }) => key}>
            {(entry, index) => (
              <th
                {...props.part("th", () => ({
                  style: pinStyle(pinOfHeader(props.pins, entry().header), props.pinsHoldWidths),
                }))}
                {...headerAttributes(entry().header)}
                {...pinAttributes(pinOfHeader(props.pins, entry().header))}
                scope="col"
                colspan={entry().header.colSpan}
              >
                <Show
                  when={utilityOf(entry().header.column)}
                  fallback={
                    <HeaderCell header={entry().header} icons={props.icons} part={props.part} />
                  }
                >
                  {(name) => (
                    <Show when={!entry().header.isPlaceholder}>
                      <UtilityHeader
                        {...props.look}
                        name={name()}
                        table={entry().header.column.table}
                      />
                    </Show>
                  )}
                </Show>
                <Show
                  when={
                    (index() < group().headers.length - 1 || props.resizesLast) &&
                    resizableLeaves(entry().header).length > 0
                  }
                >
                  <ResizeHandle
                    header={entry().header}
                    part={props.part}
                    resize={props.resize}
                    onFit={() => props.onFit(entry().header)}
                  />
                </Show>
              </th>
            )}
          </For>
          <Show when={props.withBuffer}>
            <HeaderFiller part={props.part} />
          </Show>
        </tr>
      )}
    </For>
  );
}
