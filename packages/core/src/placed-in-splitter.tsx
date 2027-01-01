import type { JSX } from "@solidjs/web";
import { type Accessor, createMemo, createRoot, getOwner, runWithOwner } from "solid-js";
import { placedPane } from "#/src/splitter-context.ts";
import type { SplitterPanel } from "#/src/splitter-types.ts";

type PlacedInSplitterProps = {
  readonly placeKey: string;
  readonly id: string;
  readonly label: string | undefined;
  readonly panel: SplitterPanel;
  readonly children: JSX.Element;
};

function memoOnFirstRead(read: () => JSX.Element): Accessor<JSX.Element> {
  const owner = createRoot(() => getOwner());
  const held: { memo?: Accessor<JSX.Element> } = {};
  return () => {
    held.memo ??= runWithOwner(owner, () => createMemo(read));
    return held.memo();
  };
}

export function PlacedInSplitter(props: PlacedInSplitterProps): JSX.Element {
  return placedPane({
    key: () => props.placeKey,
    id: () => props.id,
    label: () => props.label,
    panel: () => props.panel,
    element: memoOnFirstRead(() => props.children),
  });
}
