import { iconBox } from "@osechi/core/authoring";
import type { ComponentProps, JSX } from "@solidjs/web";
import { createMemo, Show } from "solid-js";
import { HeaderContent } from "#/src/internal-content.tsx";
import { sortOf } from "#/src/internal-header.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridHeader } from "#/src/types.ts";

type HeaderPart = (
  name: "headerCell" | "headerLabel" | "sortIcon",
) => Pick<ComponentProps<"span">, "class" | "style">;

type Icon = string | number | (() => JSX.Element);

export type SortIcons = {
  /** The icon of a column that the rows are sorted by. It points down, for a sort from high to low, and the grid turns it over for the other direction. A function draws one for each header. */
  sortedIcon?: Icon;
  /** The icon of a column that can sort the rows and does not now. A function draws one for each header. */
  unsortedIcon?: Icon;
};

type HeaderCellProps<Data extends RowData> = {
  readonly header: DataGridHeader<Data>;
  readonly icons: SortIcons;
  readonly part: HeaderPart;
};

function SortedIcon(): JSX.Element {
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
      <path
        d="M2.25 4.25 6 8l3.75-3.75"
        stroke="currentColor"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

function UnsortedIcon(): JSX.Element {
  return (
    <svg {...iconBox("100%")} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M5 6.25 8 3.25l3 3M5 9.75l3 3 3-3"
        stroke="currentColor"
        stroke-width="1.25"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
  );
}

function drawn(icon: Icon): JSX.Element {
  return typeof icon === "function" ? icon() : icon;
}

export function HeaderCell<Data extends RowData>(props: HeaderCellProps<Data>): JSX.Element {
  const sort = createMemo(() => sortOf(props.header));
  let pressedWith: KeyboardEvent | undefined;
  const label = () => (
    <span {...props.part("headerLabel")}>
      <HeaderContent header={props.header} />
    </span>
  );
  return (
    <Show when={sort()} fallback={<div {...props.part("headerCell")}>{label()}</div>}>
      {(sorted) => (
        <button
          type="button"
          {...props.part("headerCell")}
          onKeyDown={(event) => {
            pressedWith = event.key === "Enter" || event.key === " " ? event : undefined;
          }}
          onClick={(event) => {
            props.header.column.getToggleSortingHandler()?.(
              event.detail === 0 && pressedWith ? pressedWith : event,
            );
            pressedWith = undefined;
          }}
        >
          {label()}
          <span
            {...props.part("sortIcon")}
            aria-hidden="true"
            data-sorted={sorted() === "none" ? undefined : sorted()}
          >
            <Show when={sorted() === "none"} fallback={drawn(props.icons.sortedIcon ?? SortedIcon)}>
              {drawn(props.icons.unsortedIcon ?? UnsortedIcon)}
            </Show>
          </span>
        </button>
      )}
    </Show>
  );
}

export function HeaderFiller(props: {
  readonly part: (name: "th") => Pick<ComponentProps<"td">, "class" | "style">;
}): JSX.Element {
  const filler = props.part("th");
  return <td {...filler} aria-hidden="true" data-resize-buffer="" />;
}
