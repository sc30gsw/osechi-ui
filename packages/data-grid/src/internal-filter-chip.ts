import { untrack } from "solid-js";
import { rendersSomething } from "@osechi/core/authoring";
import type { JSX } from "@solidjs/web";
import type { DataGridFilterChip, DataGridFilterChipProps } from "#/src/DataGridFilterChip.tsx";

export type FilterChipPart = Exclude<keyof typeof DataGridFilterChip.classes, "root">;

export type FilterChipLook = {
  children?: never;
  /** The props of the button that clears the filter. */
  clearButtonProps?: DataGridFilterChipProps["clearButtonProps"];
  /** The id of the column. */
  column: string;
  /** The props of the button that holds the label and the value. */
  controlProps?: DataGridFilterChipProps["controlProps"];
  disabled?: boolean;
  /** The name on the chip: that of the column unless given. */
  label?: JSX.Element;
  /** What stands before the label, a plus while the column is not filtered unless given. `null` shows nothing. */
  leftSection?: JSX.Element;
  /** The props of the Popover that edits the filter. */
  popoverProps?: DataGridFilterChipProps["popoverProps"];
};

export const filterChipLookKeys = [
  "clearButtonProps",
  "column",
  "controlProps",
  "disabled",
  "label",
  "leftSection",
  "popoverProps",
] as const satisfies readonly (keyof FilterChipLook)[];

export function shownOr(given: JSX.Element, fallback: JSX.Element): JSX.Element {
  return rendersSomething(given) ? given : fallback;
}

type OnceOpen = { readonly editor: () => JSX.Element };

export function onceOpen(editor: () => JSX.Element): JSX.Element {
  return { editor } satisfies OnceOpen as unknown as JSX.Element;
}

const isOnceOpen = (given: unknown): given is OnceOpen =>
  typeof given === "object" && given !== null && "editor" in given;

export function madeOnce(given: unknown): JSX.Element {
  return isOnceOpen(given) ? untrack(given.editor) : (given as JSX.Element);
}
