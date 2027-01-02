import type { ComponentProps, JSX } from "@solidjs/web";
import { createMemo, For, Show } from "solid-js";
import { ExpandToggle } from "#/src/internal-expand-toggle.tsx";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridLabels, DataGridRow, DataGridTable } from "#/src/types.ts";

export type Tree = {
  readonly columnId: string;
  readonly lastIds: ReadonlySet<string> | undefined;
};

type GuideLine = "through" | "branch" | "end" | "none";

type TreeCellProps<Data extends RowData> = {
  readonly children: JSX.Element;
  readonly labels: Partial<DataGridLabels> | undefined;
  readonly part: (
    name: "treeGuide" | "treeIndent" | "treeLabel" | "treeToggle",
    own?: () => Pick<ComponentProps<"div">, "style">,
  ) => Pick<ComponentProps<"div">, "class" | "style">;
  readonly row: DataGridRow<Data>;
  readonly lastIds: ReadonlySet<string> | undefined;
};

const isBeside = <Data extends RowData>(one: DataGridRow<Data>, other: DataGridRow<Data>) =>
  one.getIsPinned() === other.getIsPinned();

export function lastIdsOf<Data extends RowData>(table: DataGridTable<Data>): ReadonlySet<string> {
  return new Set(
    table
      .getSortedRowModel()
      .flatRows.flatMap(({ subRows }) =>
        subRows.filter(
          (row, index) => !subRows.slice(index + 1).some((next) => isBeside(row, next)),
        ),
      )
      .map(({ id }) => id),
  );
}

function linesOf<Data extends RowData>(
  row: DataGridRow<Data>,
  lastIds: ReadonlySet<string>,
): GuideLine[] {
  const family = [...row.getParentRows(), row];
  return family.slice(1).map((member, level) => {
    const parent = family[level];
    if (!parent || !isBeside(parent, row) || !isBeside(member, row)) return "none";
    if (lastIds.has(member.id)) return member === row ? "end" : "none";
    return member === row ? "branch" : "through";
  });
}

export function TreeCell<Data extends RowData>(props: TreeCellProps<Data>): JSX.Element {
  const lines = createMemo(() => (props.lastIds ? linesOf(props.row, props.lastIds) : []));
  const toggle = props.part("treeToggle");
  return (
    <div {...props.part("treeIndent", () => ({ style: { "--data-grid-depth": props.row.depth } }))}>
      <For each={lines()} keyed={false}>
        {(line, level) => {
          const guide = props.part("treeGuide", () => ({ style: { "--data-grid-level": level } }));
          return <span {...guide} data-line={line()} />;
        }}
      </For>
      <Show
        when={props.row.getCanExpand()}
        fallback={
          <span
            {...toggle}
            aria-hidden="true"
            data-leaf=""
            data-joined={lines().length > 0 ? "" : undefined}
          />
        }
      >
        <ExpandToggle labels={props.labels} look={toggle} row={props.row} />
      </Show>
      <div {...props.part("treeLabel")}>{props.children}</div>
    </div>
  );
}
