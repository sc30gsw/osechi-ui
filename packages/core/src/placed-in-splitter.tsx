import type { JSX } from "@solidjs/web";
import { createMemo } from "solid-js";
import { placedPane } from "#/src/splitter-context.ts";
import type { SplitterPanel } from "#/src/splitter-types.ts";

type PlacedInSplitterProps = {
  readonly placeKey: string;
  readonly id: string;
  readonly label: string | undefined;
  readonly panel: SplitterPanel;
  readonly children: JSX.Element;
};

export function PlacedInSplitter(props: PlacedInSplitterProps): JSX.Element {
  return placedPane({
    key: () => props.placeKey,
    id: () => props.id,
    label: () => props.label,
    panel: () => props.panel,
    element: createMemo(() => props.children, { lazy: true }),
  });
}
