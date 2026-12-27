import type { JSX } from "@solidjs/web";
import { For, merge, Show } from "solid-js";
import type { RootGiven } from "#/src/part-props.ts";
import type { GivenToPart } from "#/src/parts.ts";
import type { FlatTreeLineState } from "#/src/tree-data.ts";

type FlatRow = {
  readonly value: () => string;
  readonly selected: () => boolean;
  readonly press: (event: MouseEvent) => void;
};

export function flatRowProps(
  part: (name: "label", given: GivenToPart) => RootGiven,
  { value, selected, press }: FlatRow,
): RootGiven {
  const row = part("label", () => ({
    "data-value": value(),
    "data-selected": selected() ? "" : undefined,
  }));
  return merge(row, { onClick: press });
}

export function FlatTreeLines(props: {
  readonly path: readonly FlatTreeLineState[] | undefined;
  readonly part: (name: "line", given: GivenToPart) => object;
}): JSX.Element {
  return (
    <For each={props.path}>
      {(state, index) => {
        const line = props.part("line", () => ({
          "data-line": state,
          style: { "--tree-level": index() + 2 },
        }));
        return (
          <Show when={state !== "none"}>
            <span {...line} aria-hidden="true" />
          </Show>
        );
      }}
    </For>
  );
}
