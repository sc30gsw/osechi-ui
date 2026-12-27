import {
  createTree,
  FlatTreeNode,
  type FlatTreeNodeProps,
  flattenTreeData,
  type TreeNodeData,
} from "@osechi/core";
import { createMemo, createSignal, For, onSettled } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import {
  FileRow,
  focusNode,
  nodeOf,
  projectFiles,
  rowOf,
  selectedValues,
  shownValues,
} from "#/tree-scene.tsx";

const meta = {
  component: FlatTreeNode,
  argTypes: argTypesOf(FlatTreeNode),
  args: {
    node: { value: "src/pages", label: "pages" },
    level: 2,
    parent: "src",
    hasChildren: true,
    expanded: false,
  },
  render: (args: Omit<FlatTreeNodeProps, "store">) => {
    const store = createTree();
    return (
      <div role="tree" data-tree-root="" aria-label="Files">
        <FlatTreeNode store={store} {...args} />
      </div>
    );
  },
} satisfies ComponentMeta<typeof FlatTreeNode>;

export default meta;

type Story = ComponentStory<ComponentMeta<typeof FlatTreeNode>>;

type Settings = Partial<
  Pick<
    FlatTreeNodeProps,
    | "expandOnClick"
    | "expandOnSpace"
    | "checkOnSpace"
    | "selectOnClick"
    | "renderNode"
    | "onScrollToIndex"
  >
>;

function FlatTree(props: { settings: Settings; lines?: boolean; shown?: number }) {
  const store = createTree({ initialExpandedState: { src: true } });
  onSettled(() => store.initialize(projectFiles));
  const rows = createMemo(() => flattenTreeData(projectFiles, store.expandedState()));
  return (
    <div
      role="tree"
      data-tree-root=""
      data-with-lines={props.lines ? "" : undefined}
      aria-label="Files"
    >
      <For each={rows().slice(0, props.shown)} keyed={(row) => row.node.value}>
        {(row) => <FlatTreeNode {...row()} {...props.settings} store={store} flatData={rows()} />}
      </For>
    </div>
  );
}

const set = (settings: Settings, lines = false): Pick<Story, "render"> => ({
  render: () => <FlatTree settings={settings} lines={lines} />,
});

const expanded = (canvasElement: HTMLElement, value: string) =>
  nodeOf(canvasElement, value).getAttribute("aria-expanded");

const checked = (canvasElement: HTMLElement, value: string) =>
  nodeOf(canvasElement, value).getAttribute("aria-checked");

export const Configurator: Story = configuratorOf(meta);

export const OneRowClosed: Story = {
  args: { hasChildren: true, expanded: false },
  play: async ({ canvasElement }) => {
    await expect(expanded(canvasElement, "src/pages")).toBe("false");
  },
};

export const OneRowOpen: Story = {
  args: { hasChildren: true, expanded: true },
  play: async ({ canvasElement }) => {
    await expect(expanded(canvasElement, "src/pages")).toBe("true");
  },
};

export const OneRowWithoutChildren: Story = {
  args: { node: { value: "readme.md", label: "readme.md" }, hasChildren: false },
  play: async ({ canvasElement }) => {
    await expect(expanded(canvasElement, "readme.md")).toBeNull();
  },
};

export const APressExpands: Story = {
  ...set({ expandOnClick: true }),
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "src/components"));
    await expect(expanded(canvasElement, "src/components")).toBe("true");
    await expect(shownValues(canvasElement)).toContain("src/components/Button.tsx");
  },
};

export const APressLeavesItClosed: Story = {
  ...set({ expandOnClick: false }),
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "src/components"));
    await expect(expanded(canvasElement, "src/components")).toBe("false");
  },
};

export const TheKeysMoveThroughIt: Story = {
  ...set({ expandOnSpace: true }),
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src");
    await userEvent.keyboard("{ArrowDown} ");
    await expect(nodeOf(canvasElement, "src/components")).toHaveFocus();
    await expect(expanded(canvasElement, "src/components")).toBe("true");
    await userEvent.keyboard("{End}");
    await expect(nodeOf(canvasElement, "readme.md")).toHaveFocus();
  },
};

export const SpaceDoesNothing: Story = {
  ...set({ expandOnSpace: false }),
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src");
    await userEvent.keyboard(" ");
    await expect(expanded(canvasElement, "src")).toBe("true");
  },
};

export const SpaceChecks: Story = {
  ...set({ checkOnSpace: true }),
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src/index.ts");
    await userEvent.keyboard(" ");
    await expect(checked(canvasElement, "src/index.ts")).toBe("true");
    await expect(checked(canvasElement, "src")).toBe("mixed");
  },
};

export const SpaceDoesNotCheck: Story = {
  ...set({ checkOnSpace: false }),
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src/index.ts");
    await userEvent.keyboard(" ");
    await expect(checked(canvasElement, "src/index.ts")).toBeNull();
  },
};

export const APressSelects: Story = {
  ...set({ selectOnClick: true }),
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "package.json"));
    await expect(selectedValues(canvasElement)).toEqual(["package.json"]);
  },
};

export const APressDoesNotSelect: Story = {
  ...set({ selectOnClick: false }),
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "package.json"));
    await expect(selectedValues(canvasElement)).toEqual([]);
  },
};

export const FileIconsAndLines: Story = {
  ...set({ renderNode: (row) => <FileRow row={row} /> }, true),
  play: async ({ canvasElement }) => {
    await expect(rowOf(canvasElement, "package.json").querySelector("[data-icon]")).toHaveAttribute(
      "data-icon",
      "file",
    );
  },
};

export const AsksForARowItDoesNotRender: Story = {
  args: { onScrollToIndex: fn() },
  render: (args) => <FlatTree settings={{ onScrollToIndex: args.onScrollToIndex }} shown={2} />,
  play: async ({ args, canvasElement }) => {
    focusNode(canvasElement, "src");
    await userEvent.keyboard("{End}");
    await expect(args.onScrollToIndex).toHaveBeenCalledExactlyOnceWith(4);
    await expect(nodeOf(canvasElement, "src")).toHaveFocus();
  },
};

const rowHeight = 36;
const shownRows = 8;

const manyFiles: TreeNodeData[] = Array.from({ length: 100 }, (_, folder) => ({
  value: `folder-${folder}`,
  label: `Folder ${folder}`,
  children: Array.from({ length: 100 }, (_file, file) => ({
    value: `folder-${folder}/file-${file}`,
    label: `File ${file}`,
  })),
}));

function LongTree(props: Pick<FlatTreeNodeProps, "onScrollToIndex">) {
  const store = createTree();
  onSettled(() => {
    store.initialize(manyFiles);
    store.expandAllNodes();
  });
  const [first, setFirst] = createSignal(0);
  const rows = createMemo(() => flattenTreeData(manyFiles, store.expandedState()));
  let list: HTMLDivElement | undefined;
  return (
    <div
      ref={(element) => {
        list = element;
      }}
      role="tree"
      data-tree-root=""
      aria-label="Many files"
      style={{ height: `${rowHeight * shownRows}px`, overflow: "auto" }}
      onScroll={(event) => setFirst(Math.floor(event.currentTarget.scrollTop / rowHeight))}
    >
      <div role="none" style={{ height: `${rows().length * rowHeight}px`, position: "relative" }}>
        <For each={rows().slice(first(), first() + shownRows + 1)} keyed={(row) => row.node.value}>
          {(row, index) => (
            <FlatTreeNode
              {...row()}
              store={store}
              flatData={rows()}
              onScrollToIndex={(to) => {
                props.onScrollToIndex?.(to);
                list?.scrollTo({ top: to * rowHeight });
              }}
              style={{
                position: "absolute",
                "inset-inline": 0,
                top: `${(first() + index()) * rowHeight}px`,
              }}
            />
          )}
        </For>
      </div>
    </div>
  );
}

export const TenThousandRows: Story = {
  args: { onScrollToIndex: fn() },
  render: (args) => <LongTree onScrollToIndex={args.onScrollToIndex} />,
  play: async ({ args, canvasElement }) => {
    await waitFor(() => expect(shownValues(canvasElement)).toContain("folder-0/file-0"));
    await expect(shownValues(canvasElement).length).toBeLessThan(20);
    focusNode(canvasElement, "folder-0");
    await userEvent.keyboard("{End}");
    await expect(args.onScrollToIndex).toHaveBeenCalledWith(10_099);
    await waitFor(() => expect(nodeOf(canvasElement, "folder-99/file-99")).toHaveFocus());
  },
};
