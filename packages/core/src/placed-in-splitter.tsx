import type { JSX } from "@solidjs/web";
import { type Accessor, createMemo, getOwner, runWithOwner } from "solid-js";
import { placedPane } from "#/src/splitter-context.ts";
import type { SplitterPanel } from "#/src/splitter-types.ts";

type PlacedInSplitterProps = {
  readonly placeKey: string;
  readonly id: string;
  readonly label: string | undefined;
  readonly panel: SplitterPanel;
  readonly children: JSX.Element;
};

function drawnOnceAsked(draw: () => JSX.Element): Accessor<JSX.Element> {
  const owner = getOwner();
  const held: { drawn?: Accessor<JSX.Element> } = {};
  return () => {
    held.drawn ??= runWithOwner(owner, () => createMemo(draw));
    return held.drawn();
  };
}

export function PlacedInSplitter(props: PlacedInSplitterProps): JSX.Element {
  return placedPane({
    key: () => props.placeKey,
    id: () => props.id,
    label: () => props.label,
    panel: () => props.panel,
    element: drawnOnceAsked(() => props.children),
  });
}
