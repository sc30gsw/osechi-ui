import type { JSX } from "@solidjs/web";
import { createMemo, For, onCleanup, Show, untrack } from "solid-js";
import { Loader } from "#/src/Loader.tsx";
import type { RootGiven } from "#/src/part-props.ts";
import { isBranch, isExpandedIn, loadedChildrenOf, type TreeNodeData } from "#/src/tree-data.ts";
import { type TreeItem, type TreeItemSettings, treeCheckedAttribute } from "#/src/tree-item.ts";
import type {
  RenderTreeNode,
  RenderTreeNodePayload,
  TreeDragHandleProps,
} from "#/src/tree-node-payload.ts";
import type { TreeStore } from "#/src/tree-store.ts";

export type TreeNodeState = {
  readonly item: () => TreeItem;
  readonly expanded: () => boolean;
  readonly isLoading: () => boolean;
};

export type TreeParts = {
  readonly store: TreeStore;
  readonly settings: () => TreeItemSettings;
  readonly renderNode: () => RenderTreeNode | undefined;
  readonly itemProps: (
    given: () => Readonly<Record<string, string | undefined>>,
    state: TreeNodeState,
    element: (item: HTMLElement) => void,
  ) => object;
  readonly rowProps: (state: TreeNodeState) => RootGiven;
  readonly groupProps: (value: () => string) => object;
  readonly showsGroup: (value: string) => boolean;
  readonly loaderProps: (level: number) => Readonly<Record<"group" | "item" | "row", object>>;
  readonly handleFor: (value: () => string) => TreeDragHandleProps | undefined;
  readonly placed: (value: string, element: HTMLElement) => () => void;
};

type TreeNodesProps = {
  readonly nodes: readonly TreeNodeData[];
  readonly level: number;
  readonly tree: TreeParts;
};

export function TreeNodes(props: TreeNodesProps): JSX.Element {
  return (
    <For each={props.nodes} keyed={(node) => node.value}>
      {(node) => <TreeNode node={node()} level={props.level} tree={props.tree} />}
    </For>
  );
}

function TreeNode(props: {
  readonly node: TreeNodeData;
  readonly level: number;
  readonly tree: TreeParts;
}): JSX.Element {
  const tree = untrack(() => props.tree);
  const { store } = tree;
  const value = () => props.node.value;
  const children = () => loadedChildrenOf(props.node);
  const hasChildren = () => isBranch(props.node);
  const expanded = createMemo(() => isExpandedIn(store.expandedState(), value()));
  const selected = createMemo(() => store.selectedState().includes(value()));
  const isLoading = () => store.isNodeLoading(value());
  const state: TreeNodeState = {
    item: () => ({
      value: value(),
      hasChildren: hasChildren(),
      store,
      settings: tree.settings(),
    }),
    expanded,
    isLoading,
  };
  let leave: (() => void) | undefined;
  onCleanup(() => leave?.());
  const elementProps = tree.rowProps(state);
  const dragHandleProps = createMemo(() => tree.handleFor(value));
  const payload: RenderTreeNodePayload = {
    get level() {
      return props.level;
    },
    get expanded() {
      return expanded();
    },
    get hasChildren() {
      return hasChildren();
    },
    get selected() {
      return selected();
    },
    get isRoot() {
      return props.level === 1;
    },
    get isLoading() {
      return isLoading();
    },
    get loadError() {
      return store.getNodeLoadError(value());
    },
    get node() {
      return props.node;
    },
    store,
    elementProps,
    get dragHandleProps() {
      return dragHandleProps();
    },
  };
  return (
    <li
      {...tree.itemProps(
        () => ({
          "aria-busy": isLoading() ? "true" : undefined,
          "aria-checked": tree.settings().checkOnSpace
            ? treeCheckedAttribute(store, value())
            : undefined,
        }),
        state,
        (element) => {
          leave = tree.placed(untrack(value), element);
        },
      )}
    >
      <Show when={tree.renderNode()} fallback={<div {...elementProps}>{props.node.label}</div>}>
        {(render) => untrack(render)(payload)}
      </Show>
      <Show when={children().length > 0 && (expanded() || tree.showsGroup(value()))}>
        <ul {...tree.groupProps(value)}>
          <TreeNodes nodes={children()} level={props.level + 1} tree={tree} />
        </ul>
      </Show>
      <Show when={expanded() && isLoading() && children().length === 0}>
        <LoadingRow tree={tree} level={props.level + 1} />
      </Show>
    </li>
  );
}

function LoadingRow(props: { readonly tree: TreeParts; readonly level: number }): JSX.Element {
  const { group, item, row } = untrack(() => props.tree.loaderProps(props.level));
  return (
    <ul {...group} role="group">
      <li {...item} role="none">
        <div {...row}>
          <Loader size={16} />
        </div>
      </li>
    </ul>
  );
}
