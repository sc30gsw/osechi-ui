import { createUncontrolled } from "@osechi/primitives";
import { type Accessor, untrack } from "solid-js";
import { access, type MaybeAccessor } from "#/src/access.ts";
import { createAskedValue } from "#/src/asked-value.ts";
import { createKept } from "#/src/kept-value.ts";
import { isExpandedIn, type TreeExpandedState } from "#/src/tree-data.ts";
import { treeSelectionAfter, type TreeSelectionEvent } from "#/src/tree-key-states.ts";
import {
  loadsOnExpand,
  notLoaded,
  treeExpansionAfter,
  type TreeExpansionEvent,
  type TreeLoad,
  treeLoadAfter,
  type TreeLoadEvent,
} from "#/src/tree-load-states.ts";
import { createTreeScroll } from "#/src/tree-scroll.ts";
import {
  allLeavesOf,
  checkedLeavesOf,
  checkedStatusesOf,
  hasSameShape,
  indexOf,
  leavesUnder,
  pathTo,
  shapeOf,
  type TreeIndex,
  type TreeShape,
  waitsForChildren,
  withEveryNode,
} from "#/src/tree-shape.ts";
import type { TreeStore, TreeStoreOptions } from "#/src/tree-store.ts";

type KnownData = { readonly shape: readonly TreeShape[]; readonly index: TreeIndex };

type NodeLoad = { readonly load: TreeLoad; readonly error: Error | null };

function createAsked<T extends object>(
  value: MaybeAccessor<T | undefined> | undefined,
  first: T,
  copyOf: (value: T) => T,
  onChange: (value: T) => void,
) {
  const [shown, set] = createUncontrolled<T>({
    value: () => access(value),
    defaultValue: () => first,
    finalValue: first,
    onChange,
  });
  const { now, ask } = createAskedValue(shown, set);
  return {
    shown,
    now,
    newest: () => {
      shown();
      return now();
    },
    ask: (next: T) => ask(copyOf(next)),
  };
}

const nextOf = <T extends object>(value: T | ((previous: T) => T), previous: () => T): T =>
  typeof value === "function" ? value(previous()) : value;

const isSameList = (one: readonly string[], other: readonly string[]) =>
  one.length === other.length && one.every((value, index) => value === other[index]);

/**
 * The state of a `Tree`: which nodes are expanded, selected and checked, and which children are
 * loading. Give it to `Tree` as `store`, or to each `FlatTreeNode`.
 *
 * ```tsx
 * const tree = createTree({ initialExpandedState: getTreeExpandedState(data, ["src"]) });
 * <Button onClick={() => tree.expandAllNodes()}>Expand all</Button>
 * <Tree data={data} store={tree} />
 * ```
 * @public
 */
export function createTree(options: TreeStoreOptions = {}): TreeStore {
  const expanded = createAsked<TreeExpandedState>(
    options.expandedState,
    options.initialExpandedState ?? {},
    (state) => ({ ...state }),
    (state) => options.onExpandedStateChange?.(state),
  );
  const selected = createAsked<string[]>(
    options.selectedState,
    options.initialSelectedState ?? [],
    (values) => [...values],
    (values) => options.onSelectedStateChange?.(values),
  );
  const checked = createAsked<string[]>(
    options.checkedState,
    options.initialCheckedState ?? [],
    (values) => [...values],
    (values) => options.onCheckedStateChange?.(values),
  );
  const anchor = createKept<string | null>(null);
  const data = createKept<KnownData>({ shape: [], index: new Map() });
  const loads = createKept<ReadonlyMap<string, NodeLoad>>(new Map());

  const flag = (value: MaybeAccessor<boolean | undefined> | undefined): Accessor<boolean> => {
    return () => access(value) === true;
  };
  const multiple = flag(options.multiple);
  const checkStrictly = flag(options.checkStrictly);
  const isStrict = () => untrack(checkStrictly);

  const loadIn = (all: ReadonlyMap<string, NodeLoad>, value: string): NodeLoad =>
    all.get(value) ?? { load: notLoaded(), error: null };
  const keepLoad = (value: string, event: TreeLoadEvent, error: Error | null = null): boolean => {
    const before = loadIn(loads.now(), value).load;
    const load = treeLoadAfter(before, event);
    if (load === before) return false;
    loads.keep(new Map(loads.now()).set(value, { load, error }));
    return true;
  };
  const loadNode = async (value: string) => {
    if (options.onLoadChildren === undefined || !keepLoad(value, "request")) return;
    try {
      await options.onLoadChildren(value);
      keepLoad(value, "resolve");
    } catch (error) {
      keepLoad(value, "reject", error instanceof Error ? error : new Error(String(error)));
    }
  };
  const loadOnExpand = (value: string) => {
    const placed = data.now().index.get(value);
    if (placed === undefined) return;
    if (loadsOnExpand(loadIn(loads.now(), value).load, waitsForChildren(placed.node))) {
      void loadNode(value);
    }
  };

  const expand = (event: TreeExpansionEvent, value: string) => {
    const state = expanded.now();
    const { expanded: isExpanded, calls } = treeExpansionAfter(
      Object.hasOwn(state, value) ? state[value] : undefined,
      event,
    );
    if (calls !== null) options[calls]?.(value);
    if (isExpanded) loadOnExpand(value);
    expanded.ask({ ...state, [value]: isExpanded });
  };
  const expandParents = (value: string) => {
    const state = expanded.now();
    const collapsed = (pathTo(data.now().index, value) ?? [])
      .slice(0, -1)
      .filter((parent) => !isExpandedIn(state, parent));
    if (collapsed.length === 0) return;
    for (const parent of collapsed) {
      options.onNodeExpand?.(parent);
      loadOnExpand(parent);
    }
    expanded.ask({ ...state, ...Object.fromEntries(collapsed.map((parent) => [parent, true])) });
  };

  const selects = (event: TreeSelectionEvent) => {
    const next = treeSelectionAfter(
      { selected: selected.now(), anchor: anchor.now() },
      event,
      untrack(multiple),
    );
    anchor.keep(next.anchor);
    selected.ask([...next.selected]);
  };

  const checkedOf = ({ index }: KnownData, state: readonly string[], strictly: boolean) =>
    strictly ? [...state] : checkedLeavesOf(index, state);
  const checkedNow = () => checkedOf(data.now(), checked.now(), isStrict());
  const under = (value: string) => leavesUnder(data.now().index, value);
  const uncheckNode = (value: string) => {
    const dropped = new Set(isStrict() ? [value] : [value, ...under(value)]);
    checked.ask(checkedNow().filter((each) => !dropped.has(each)));
  };

  let looked:
    | { readonly of: readonly unknown[]; readonly statuses: ReadonlyMap<string, boolean> }
    | undefined;
  const everyNode = () => Object.keys(withEveryNode(expanded.now(), data.now().index));
  const checkedNodes = () => {
    const known = data.newest();
    const state = checked.newest();
    if (checkStrictly()) {
      return state.map((value) => {
        const node = known.index.get(value)?.node;
        const hasChildren =
          node !== undefined && (node.hasChildren || Boolean(node.children?.length));
        return { checked: true, indeterminate: false, value, hasChildren };
      });
    }
    return checkedStatusesOf(known.shape, checkedLeavesOf(known.index, state));
  };
  const statusOf = (value: string): "checked" | "indeterminate" | "unchecked" => {
    const known = data.newest();
    const state = checked.newest();
    if (checkStrictly()) return state.includes(value) ? "checked" : "unchecked";
    const of = [known, state];
    if (looked === undefined || of.some((each, index) => each !== looked?.of[index])) {
      looked = {
        of,
        statuses: new Map([
          ...checkedLeavesOf(known.index, state).map((leaf) => [leaf, true] as const),
          ...checkedNodes().map((node) => [node.value, node.checked] as const),
        ]),
      };
    }
    const status = looked.statuses.get(value);
    if (status === undefined) return "unchecked";
    return status ? "checked" : "indeterminate";
  };

  const scroll = createTreeScroll({
    pathTo: (value) => pathTo(data.now().index, value),
    isExpanded: (value) => isExpandedIn(expanded.now(), value),
    expandParents,
  });

  return {
    checkStrictly,
    multiple,
    expandedState: expanded.shown,
    selectedState: selected.shown,
    checkedState: checked.shown,
    anchorNode: anchor.shown,
    getExpandedState: expanded.now,
    getSelectedState: selected.now,
    getCheckedState: checked.now,
    getAnchorNode: anchor.now,
    initialize: (given) =>
      untrack(() => {
        const shape = shapeOf(given);
        if (!hasSameShape(data.now().shape, shape)) data.keep({ shape, index: indexOf(shape) });
        const { index } = data.now();
        const state = expanded.now();
        const whole = withEveryNode(state, index);
        if (whole !== state) expanded.ask(whole);
        if (!checkStrictly()) {
          const leaves = checkedLeavesOf(index, checked.now());
          if (!isSameList(leaves, checked.now())) checked.ask(leaves);
        }
        scroll.dataChanged();
      }),
    toggleExpanded: (value) => expand("toggle", value),
    collapse: (value) => expand("collapse", value),
    expand: (value) => expand("expand", value),
    expandAllNodes: () => {
      const values = everyNode();
      for (const value of values) loadOnExpand(value);
      expanded.ask(Object.fromEntries(values.map((value) => [value, true])));
    },
    collapseAllNodes: () =>
      expanded.ask(Object.fromEntries(everyNode().map((value) => [value, false]))),
    setExpandedState: (value) => expanded.ask(nextOf(value, expanded.now)),
    toggleSelected: (value) => selects({ type: "toggle", value }),
    select: (value) => selects({ type: "select", value }),
    deselect: (value) => selects({ type: "deselect", value }),
    clearSelected: () => selects({ type: "clear" }),
    setSelectedState: (value) => selected.ask(nextOf(value, selected.now)),
    checkNode: (value) => {
      if (isStrict() && checked.now().includes(value)) return;
      const added = isStrict() ? [value] : under(value);
      checked.ask([...new Set([...checkedNow(), ...added])]);
    },
    uncheckNode,
    checkAllNodes: () =>
      checked.ask(isStrict() ? [...data.now().index.keys()] : allLeavesOf(data.now().shape)),
    uncheckAllNodes: () => checked.ask([]),
    setCheckedState: (value) =>
      checked.ask(checkedOf(data.now(), nextOf(value, checked.now), isStrict())),
    getCheckedNodes: checkedNodes,
    isNodeChecked: (value) => statusOf(value) === "checked",
    isNodeIndeterminate: (value) => statusOf(value) === "indeterminate",
    isNodeLoading: (value) => loadIn(loads.newest(), value).load.status === "loading",
    getNodeLoadError: (value) => loadIn(loads.newest(), value).error,
    loadNode,
    invalidateNode: (value) => void keepLoad(value, "invalidate"),
    getNodePath: (value) => pathTo(data.newest().index, value),
    expandParents,
    scrollTo: scroll.scrollTo,
    registerRoot: scroll.registerRoot,
    applyPendingScroll: scroll.applyPending,
  };
}
