import type { ComponentProps, JSX } from "@solidjs/web";
import { labelOf } from "#/src/internal-labels.ts";
import type { RowData } from "#/src/internal-table-core.ts";
import type { DataGridLabels, DataGridRow } from "#/src/types.ts";

type ExpandToggleProps<Data extends RowData> = {
  readonly labels: Partial<DataGridLabels> | undefined;
  readonly look: Pick<ComponentProps<"button">, "class" | "style">;
  readonly row: DataGridRow<Data>;
};

export function ExpandToggle<Data extends RowData>(props: ExpandToggleProps<Data>): JSX.Element {
  return (
    <button
      type="button"
      {...props.look}
      aria-expanded={props.row.getIsExpanded() ? "true" : "false"}
      aria-label={labelOf(props.labels, props.row.getIsExpanded() ? "collapseRow" : "expandRow")}
      onClick={(event) => {
        event.stopPropagation();
        props.row.toggleExpanded();
      }}
      onDblClick={(event) => event.stopPropagation()}
    >
      <svg
        width="12"
        height="12"
        viewBox="0 0 12 12"
        fill="none"
        aria-hidden="true"
        style={{
          rotate: "var(--data-grid-chevron-turn)",
          transition: "var(--data-grid-chevron-motion)",
        }}
      >
        <path
          d="M2.25 4.25 6 8l3.75-3.75"
          stroke="currentColor"
          stroke-width="1.5"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
    </button>
  );
}
