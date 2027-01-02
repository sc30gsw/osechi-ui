import { Checkbox, Radio } from "@osechi/core";
import { tokens } from "@osechi/core/authoring/tokens.stylex";
import * as stylex from "@stylexjs/stylex";
import type { JSX } from "@solidjs/web";
import { createUniqueId, For, Show } from "solid-js";
import { useDataGrid } from "#/src/internal-data-grid-context.ts";

const canHover = "@media (hover: hover)";
const touch = "@media (pointer: coarse)";

export const filterOptionsLook = stylex.create({
  filterOptions: {
    display: "flex",
    flexDirection: "column",
    gap: "0.0625rem",
    maxHeight: "15rem",
    overflowY: "auto",
    overscrollBehavior: "contain",
  },
  filterOption: {
    WebkitTapHighlightColor: "transparent",
    alignItems: "center",
    backgroundColor: {
      default: "transparent",
      ":active": tokens["--osechi-color-fill"],
      ":hover": { default: null, [canHover]: tokens["--osechi-color-fill"] },
    },
    borderRadius: tokens["--osechi-radius-lg"],
    cursor: tokens["--osechi-cursor-type"],
    display: "flex",
    flexShrink: 0,
    gap: "0.5rem",
    minHeight: { default: "1.875rem", [touch]: "2.75rem" },
    paddingInline: "0.5rem",
    touchAction: "manipulation",
  },
  filterOptionLabel: {
    flexGrow: 1,
    minWidth: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  filterOptionCount: {
    color: tokens["--osechi-color-muted"],
    fontSize: "0.9em",
    fontVariantNumeric: "tabular-nums",
  },
});

type FilterOption = {
  readonly value: string;
  readonly label: () => JSX.Element;
  readonly count?: number | undefined;
};

type FilterOptionsProps = {
  readonly chosen: readonly string[];
  readonly label: string;
  readonly multiple: boolean;
  readonly options: readonly FilterOption[];
  readonly part: (name: keyof typeof filterOptionsLook) => object;
  readonly unstyled: boolean | undefined;
  readonly onChoose: (value: string, pressed: boolean) => void;
};

export function FilterOptions(props: FilterOptionsProps) {
  const grid = useDataGrid("DataGrid.FilterChip");
  const name = createUniqueId();
  let isPressed = false;
  return (
    <div
      {...props.part("filterOptions")}
      aria-label={props.label}
      role={props.multiple ? "group" : "radiogroup"}
      onKeyDown={() => {
        isPressed = false;
      }}
      onPointerDown={() => {
        isPressed = true;
      }}
    >
      <For each={props.options} keyed={(option) => option.value}>
        {(option) => {
          const box = {
            get checked() {
              return props.chosen.includes(option().value);
            },
            get size() {
              return grid.size;
            },
            get unstyled() {
              return props.unstyled;
            },
            onChange: () => props.onChoose(option().value, isPressed),
          };
          const chooseAgain = () => {
            if (isPressed && box.checked) props.onChoose(option().value, true);
          };
          return (
            <label {...props.part("filterOption")}>
              <Show
                when={props.multiple}
                fallback={<Radio {...box} name={name} onClick={chooseAgain} />}
              >
                <Checkbox {...box} />
              </Show>
              <span {...props.part("filterOptionLabel")}>{option().label()}</span>
              <Show when={option().count !== undefined}>
                <span {...props.part("filterOptionCount")}>{option().count}</span>
              </Show>
            </label>
          );
        }}
      </For>
    </div>
  );
}
