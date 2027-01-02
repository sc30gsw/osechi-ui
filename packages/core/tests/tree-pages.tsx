import type { JSX } from "@solidjs/web";
import { createMemo, createSignal, flush, For, onSettled } from "solid-js";
import { library, shown } from "#/tests/popover-pages.tsx";
import type * as Library from "#/src/index.ts";

const { createTree, FlatTreeNode, flattenTreeData, Tree } = library;

export const files: Library.TreeNodeData[] = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "src/components",
        label: "components",
        children: [{ value: "src/components/Button.tsx", label: "Button.tsx" }],
      },
      { value: "src/index.ts", label: "index.ts" },
    ],
  },
  { value: "package.json", label: "package.json" },
  { value: "readme.md", label: "readme.md" },
];

type TreePageOptions = {
  readonly store?: Library.TreeStoreOptions;
  readonly tree?: Partial<Library.TreeProps>;
};

function settled() {
  flush();
  return new Promise<void>((resolve) => setTimeout(resolve)).then(() => flush());
}

export function pageOf(view: () => unknown, store: () => Library.TreeStore) {
  const page = shown(view);
  const find = (value: string) =>
    page.host.querySelector<HTMLElement>(`[role="treeitem"][data-value="${value}"]`);
  const get = (value: string) => {
    const found = find(value);
    if (found === null) throw new Error(`the tree shows no ${value}.`);
    return found;
  };
  const labelOf = (value: string) => {
    const label = get(value).querySelector<HTMLElement>(":scope > [data-value]");
    if (label === null) throw new Error(`the node ${value} has no row.`);
    return label;
  };
  return {
    host: page.host,
    store: store(),
    find,
    get,
    labelOf,
    root: () => {
      const root = page.host.querySelector<HTMLElement>('[role="tree"]');
      if (root === null) throw new Error("the page has no tree.");
      return root;
    },
    values: () =>
      [...page.host.querySelectorAll('[role="treeitem"]')].map((item) =>
        item.getAttribute("data-value"),
      ),
    focused: () => document.activeElement?.getAttribute("data-value") ?? null,
    tabStops: () =>
      [...page.host.querySelectorAll('[role="treeitem"][tabindex="0"]')].map((item) =>
        item.getAttribute("data-value"),
      ),
    click: async (value: string, init: MouseEventInit = {}) => {
      labelOf(value).dispatchEvent(
        new MouseEvent("click", { bubbles: true, cancelable: true, ...init }),
      );
      await settled();
    },
    press: async (key: string, init: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
      });
      document.activeElement?.dispatchEvent(event);
      await settled();
      return event;
    },
    settled,
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

export function treePage({ store = {}, tree = {} }: TreePageOptions = {}) {
  let made: Library.TreeStore | undefined;
  const [given, setGiven] = createSignal<Partial<Library.TreeProps>>(tree);
  const page = pageOf(
    () => {
      made = createTree(store);
      return <Tree data={files} aria-label="Files" store={made} {...given()} />;
    },
    () => {
      if (made === undefined) throw new Error("the page made no store.");
      return made;
    },
  );
  return {
    ...page,
    setProps: async (next: Partial<Library.TreeProps>) => {
      setGiven((before) => ({ ...before, ...next }));
      await settled();
    },
  };
}

type FlatPageOptions = {
  readonly data?: Library.TreeNodeData[];
  readonly store?: Library.TreeStoreOptions;
  readonly node?: Partial<Library.FlatTreeNodeProps>;
  readonly withFlatData?: boolean;
  readonly window?: number;
  readonly row?: (element: JSX.Element) => JSX.Element;
};

export function flatPage(options: FlatPageOptions = {}) {
  const [node, setNode] = createSignal<Partial<Library.FlatTreeNodeProps>>(options.node ?? {});
  const { data = files, withFlatData = true, window: size = Number.POSITIVE_INFINITY } = options;
  const { row: around = (element) => element } = options;
  let made: Library.TreeStore | undefined;
  const [first, setFirst] = createSignal(0);
  const scrolled: number[] = [];
  const page = pageOf(
    () => {
      const store = createTree(options.store);
      made = store;
      onSettled(() => store.initialize(data));
      const rows = createMemo(() => flattenTreeData(data, store.expandedState()));
      return (
        <div role="tree" data-tree-root="" aria-label="Files">
          <For each={rows().slice(first(), first() + size)} keyed={(row) => row.node.value}>
            {(row) =>
              around(
                <FlatTreeNode
                  {...row()}
                  store={store}
                  {...(withFlatData ? { flatData: rows() } : {})}
                  onScrollToIndex={(index) => {
                    scrolled.push(index);
                    setFirst(Math.max(0, Math.min(index, rows().length - size)));
                  }}
                  {...node()}
                />,
              )
            }
          </For>
        </div>
      );
    },
    () => {
      if (made === undefined) throw new Error("the page made no store.");
      return made;
    },
  );
  return {
    ...page,
    scrolled,
    setNode: async (next: Partial<Library.FlatTreeNodeProps>) => {
      setNode((before) => ({ ...before, ...next }));
      await settled();
    },
  };
}
