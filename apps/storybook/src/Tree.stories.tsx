import {
  Button,
  Checkbox,
  createTree,
  filterTreeData,
  getTreeExpandedState,
  Loader,
  mergeAsyncChildren,
  moveTreeNode,
  Stack,
  TextInput,
  Tree,
  type TreeNodeData,
  type TreeProps,
  type TreeStoreOptions,
} from "@osechi/core";
import { createSignal, Show, untrack } from "solid-js";
import { argTypesOf } from "virtual:story-controls";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { configuratorOf } from "#/configurator-story.tsx";
import { drawnUntil, isVisible } from "#/popover-plays.ts";
import type { ComponentMeta, ComponentStory } from "#/story-meta.ts";
import {
  FileRow,
  focusNode,
  FolderRow,
  nodeOf,
  projectFiles,
  rowOf,
  selectedValues,
  shownValues,
} from "#/tree-scene.tsx";

const srcOpen = { initialExpandedState: { src: true } } satisfies TreeStoreOptions;

function TreeWith(props: { tree: TreeProps; options: TreeStoreOptions }) {
  const store = createTree(untrack(() => props.options));
  return <Tree {...props.tree} store={store} />;
}

const startingAs = (options: TreeStoreOptions) => (args: TreeProps) => (
  <TreeWith tree={args} options={options} />
);

const meta = {
  component: Tree,
  argTypes: argTypesOf(Tree),
  args: { data: projectFiles, "aria-label": "Files" },
  render: (args: TreeProps) => <TreeWith tree={args} options={srcOpen} />,
} satisfies ComponentMeta<typeof Tree>;

export default meta;

type Story = ComponentStory<typeof meta>;

const expanded = (canvasElement: HTMLElement, value: string) =>
  nodeOf(canvasElement, value).getAttribute("aria-expanded");

const checked = (canvasElement: HTMLElement, value: string) =>
  nodeOf(canvasElement, value).getAttribute("aria-checked");

const lineOf = (canvasElement: HTMLElement) =>
  getComputedStyle(nodeOf(canvasElement, "src/index.ts"), "::before").content;

export const Configurator: Story = configuratorOf(meta);

export const APressExpands: Story = {
  args: { expandOnClick: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "src/components"));
    await expect(expanded(canvasElement, "src/components")).toBe("true");
    await expect(shownValues(canvasElement)).toContain("src/components/Button.tsx");
    await userEvent.click(rowOf(canvasElement, "src/components"));
    await expect(expanded(canvasElement, "src/components")).toBe("false");
  },
};

export const APressLeavesItClosed: Story = {
  args: { expandOnClick: false },
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "src/components"));
    await expect(expanded(canvasElement, "src/components")).toBe("false");
    focusNode(canvasElement, "src/components");
    await userEvent.keyboard("{ArrowRight}");
    await expect(expanded(canvasElement, "src/components")).toBe("true");
  },
};

export const TheKeysMoveThroughIt: Story = {
  args: { expandOnSpace: true },
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src");
    await userEvent.keyboard("{ArrowDown}");
    await expect(nodeOf(canvasElement, "src/components")).toHaveFocus();
    await userEvent.keyboard(" ");
    await expect(expanded(canvasElement, "src/components")).toBe("true");
    await userEvent.keyboard("{ArrowRight}");
    await expect(nodeOf(canvasElement, "src/components/Button.tsx")).toHaveFocus();
    await userEvent.keyboard("{ArrowLeft}{ArrowLeft}");
    await expect(expanded(canvasElement, "src/components")).toBe("false");
    await userEvent.keyboard("{End}");
    await expect(nodeOf(canvasElement, "readme.md")).toHaveFocus();
    await userEvent.keyboard("{Home}");
    await expect(nodeOf(canvasElement, "src")).toHaveFocus();
  },
};

export const SpaceDoesNothing: Story = {
  args: { expandOnSpace: false },
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src");
    await userEvent.keyboard(" ");
    await expect(expanded(canvasElement, "src")).toBe("true");
  },
};

export const SpaceChecks: Story = {
  args: { checkOnSpace: true },
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src/index.ts");
    await userEvent.keyboard(" ");
    await expect(checked(canvasElement, "src/index.ts")).toBe("true");
    await expect(checked(canvasElement, "src")).toBe("mixed");
  },
};

export const SpaceDoesNotCheck: Story = {
  args: { checkOnSpace: false },
  play: async ({ canvasElement }) => {
    focusNode(canvasElement, "src/index.ts");
    await userEvent.keyboard(" ");
    await expect(checked(canvasElement, "src/index.ts")).toBeNull();
  },
};

export const APressSelects: Story = {
  args: { selectOnClick: true },
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "package.json"));
    await expect(selectedValues(canvasElement)).toEqual(["package.json"]);
    await userEvent.click(rowOf(canvasElement, "src/index.ts"));
    await expect(selectedValues(canvasElement)).toEqual(["src/index.ts"]);
  },
};

export const APressDoesNotSelect: Story = {
  args: { selectOnClick: false },
  play: async ({ canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "package.json"));
    await expect(selectedValues(canvasElement)).toEqual([]);
  },
};

const withShift = async (canvasElement: HTMLElement) => {
  const user = userEvent.setup();
  await user.click(rowOf(canvasElement, "src/components"));
  await user.keyboard("{Shift>}");
  await user.click(rowOf(canvasElement, "package.json"));
  await user.keyboard("{/Shift}");
};

const severalSelected = startingAs({ ...srcOpen, multiple: true });

export const ShiftSelectsARange: Story = {
  args: { allowRangeSelection: true, selectOnClick: true, expandOnClick: false },
  render: severalSelected,
  play: async ({ canvasElement }) => {
    await withShift(canvasElement);
    await expect(selectedValues(canvasElement)).toEqual([
      "src/components",
      "src/index.ts",
      "package.json",
    ]);
  },
};

export const ShiftSelectsNoRange: Story = {
  args: { allowRangeSelection: false, selectOnClick: true, expandOnClick: false },
  render: severalSelected,
  play: async ({ canvasElement }) => {
    await withShift(canvasElement);
    await expect(selectedValues(canvasElement)).not.toContain("src/index.ts");
    await expect(selectedValues(canvasElement)).toContain("package.json");
  },
};

const besideAButton = (args: TreeProps) => (
  <Stack align="flex-start">
    <TreeWith tree={args} options={{ ...srcOpen, initialSelectedState: ["package.json"] }} />
    <Button>Outside</Button>
  </Stack>
);

export const APressOutsideClears: Story = {
  args: { clearSelectionOnOutsideClick: true },
  render: besideAButton,
  play: async ({ canvas, canvasElement }) => {
    await expect(selectedValues(canvasElement)).toEqual(["package.json"]);
    await userEvent.click(canvas.getByRole("button", { name: "Outside" }));
    await expect(selectedValues(canvasElement)).toEqual([]);
  },
};

export const APressOutsideKeeps: Story = {
  args: { clearSelectionOnOutsideClick: false },
  render: besideAButton,
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Outside" }));
    await expect(selectedValues(canvasElement)).toEqual(["package.json"]);
  },
};

export const ClosedNodesStayMounted: Story = {
  args: { keepMounted: true },
  render: startingAs({}),
  play: async ({ canvasElement }) => {
    await expect(shownValues(canvasElement)).toContain("src/components/Button.tsx");
    await expect(nodeOf(canvasElement, "src/index.ts")).not.toBeVisible();
  },
};

export const ClosedNodesLeave: Story = {
  args: { keepMounted: false },
  render: startingAs({}),
  play: async ({ canvasElement }) => {
    await expect(shownValues(canvasElement)).toEqual(["src", "package.json", "readme.md"]);
  },
};

export const Lines: Story = {
  args: { withLines: true },
  render: startingAs({ initialExpandedState: getTreeExpandedState(projectFiles, "*") }),
  play: async ({ canvasElement }) => {
    await expect(lineOf(canvasElement)).not.toBe("none");
  },
};

export const NoLines: Story = {
  args: { withLines: false },
  play: async ({ canvasElement }) => {
    await expect(lineOf(canvasElement)).toBe("none");
  },
};

export const WiderLevels: Story = {
  args: { levelOffset: 48, withLines: true },
  play: async ({ canvasElement }) => {
    const start = (value: string) =>
      Number.parseFloat(getComputedStyle(rowOf(canvasElement, value)).paddingInlineStart);
    await expect(start("src/index.ts") - start("src")).toBe(48);
  },
};

export const FileIcons: Story = {
  args: { renderNode: (row) => <FileRow row={row} /> },
  play: async ({ canvasElement }) => {
    const icon = (value: string) =>
      rowOf(canvasElement, value).querySelector("[data-icon]")?.getAttribute("data-icon");
    await expect(icon("src")).toBe("folder");
    await expect(icon("package.json")).toBe("file");
    await userEvent.click(rowOf(canvasElement, "src"));
    await expect(expanded(canvasElement, "src")).toBe("false");
  },
};

export const Checkboxes: Story = {
  args: {
    checkOnSpace: true,
    expandOnClick: false,
    expandOnSpace: false,
    renderNode: (row) => (
      <div {...row.elementProps}>
        <Checkbox.Indicator
          checked={row.store.isNodeChecked(row.node.value)}
          indeterminate={row.store.isNodeIndeterminate(row.node.value)}
          onClick={() =>
            row.store.isNodeChecked(row.node.value)
              ? row.store.uncheckNode(row.node.value)
              : row.store.checkNode(row.node.value)
          }
        />
        <span>{row.node.label}</span>
      </div>
    ),
  },
  render: startingAs({
    initialExpandedState: getTreeExpandedState(projectFiles, "*"),
    initialCheckedState: ["src/components/Button.tsx"],
  }),
  play: async ({ canvasElement }) => {
    await expect(checked(canvasElement, "src/components")).toBe("mixed");
    focusNode(canvasElement, "src/components");
    await userEvent.keyboard(" ");
    await expect(checked(canvasElement, "src/components/Card.tsx")).toBe("true");
    await expect(checked(canvasElement, "src")).toBe("mixed");
  },
};

function MovableTree(props: { tree: TreeProps }) {
  const [data, setData] = createSignal(untrack(() => props.tree.data));
  const store = createTree(srcOpen);
  return (
    <Tree
      {...props.tree}
      data={data()}
      store={store}
      onDragDrop={(payload) => {
        setData((before) => moveTreeNode(before, payload));
        props.tree.onDragDrop?.(payload);
      }}
    />
  );
}

const movable = (args: TreeProps) => <MovableTree tree={args} />;

const pickUp = async (canvasElement: HTMLElement, value: string) => {
  focusNode(canvasElement, value);
  await userEvent.keyboard("{Control>}{ArrowUp}{/Control}");
};

export const MovesANodeWithTheKeys: Story = {
  args: { onDragDrop: fn() },
  render: movable,
  play: async ({ args, canvasElement }) => {
    await pickUp(canvasElement, "readme.md");
    await userEvent.keyboard("{Enter}");
    await expect(args.onDragDrop).toHaveBeenCalledOnce();
    await expect(args.onDragDrop).toHaveBeenCalledWith(
      expect.objectContaining({ draggedNode: "readme.md" }),
    );
    await waitFor(() => expect(nodeOf(canvasElement, "readme.md")).toHaveFocus());
    await expect(shownValues(canvasElement)).not.toEqual([
      "src",
      "src/components",
      "src/index.ts",
      "package.json",
      "readme.md",
    ]);
  },
};

export const RefusesAPlace: Story = {
  args: {
    onDragDrop: fn(),
    allowDrop: fn(({ position }: { position: string }) => position !== "inside"),
  },
  render: movable,
  play: async ({ args, canvasElement }) => {
    await pickUp(canvasElement, "readme.md");
    await userEvent.keyboard("{ArrowUp}{Enter}");
    await expect(args.allowDrop).toHaveBeenCalled();
    await expect(args.onDragDrop).toHaveBeenCalledOnce();
    await expect(args.onDragDrop).not.toHaveBeenCalledWith(
      expect.objectContaining({ position: "inside" }),
    );
  },
};

const withAHandle: TreeProps["renderNode"] = (row) => (
  <div {...row.elementProps}>
    <span {...row.dragHandleProps} style={{ cursor: "grab" }}>
      ⠿
    </span>
    <span>{row.node.label}</span>
  </div>
);

export const DragsByAHandle: Story = {
  args: { onDragDrop: fn(), withDragHandle: true, renderNode: withAHandle },
  render: movable,
  play: async ({ canvas, canvasElement }) => {
    await expect(rowOf(canvasElement, "src")).toHaveAttribute("draggable", "false");
    const [handle] = canvas.getAllByText("⠿");
    if (handle === undefined) throw new Error("the row has no handle.");
    await userEvent.pointer({ keys: "[MouseLeft>]", target: handle });
    await waitFor(() => expect(rowOf(canvasElement, "src")).toHaveAttribute("draggable", "true"));
    await userEvent.pointer({ keys: "[/MouseLeft]", target: handle });
  },
};

export const DragsByTheRow: Story = {
  args: { onDragDrop: fn(), withDragHandle: false },
  render: movable,
  play: async ({ canvasElement }) => {
    await expect(rowOf(canvasElement, "src")).toHaveAttribute("draggable", "true");
  },
};

export const LabelsOfItsOwn: Story = {
  args: {
    onDragDrop: fn(),
    labels: { dragDropStart: (node) => `${node} を持ち上げました` },
  },
  render: movable,
  play: async ({ canvasElement }) => {
    await pickUp(canvasElement, "readme.md");
    await expect(canvasElement).toHaveTextContent("readme.md を持ち上げました");
    await userEvent.keyboard("{Escape}");
  },
};

const remote: TreeNodeData[] = [
  { value: "photos", label: "Photos", hasChildren: true },
  { value: "music", label: "Music", hasChildren: true },
];

const aMoment = () => new Promise((resolve) => setTimeout(resolve, 300));

function LoadedTree(props: { tree: TreeProps }) {
  const [data, setData] = createSignal(remote);
  let isRefused = false;
  const store = createTree({
    onLoadChildren: async (value) => {
      await aMoment();
      if (value === "music" && !isRefused) {
        isRefused = true;
        throw new Error("The server did not answer.");
      }
      setData((before) =>
        mergeAsyncChildren(before, value, [{ value: `${value}/one`, label: `One of ${value}` }]),
      );
    },
  });
  return (
    <Tree
      {...props.tree}
      data={data()}
      store={store}
      renderNode={(row) => (
        <div {...row.elementProps}>
          <span>{row.node.label}</span>
          <Show when={row.isLoading}>
            <Loader size="xs" aria-hidden="true" />
          </Show>
          <Show when={row.loadError}>{(error) => <span>{error().message}</span>}</Show>
        </div>
      )}
    />
  );
}

export const LoadsChildren: Story = {
  render: (args) => <LoadedTree tree={args} />,
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(rowOf(canvasElement, "photos"));
    await canvas.findByText("One of photos");
    await userEvent.click(rowOf(canvasElement, "music"));
    await canvas.findByText("The server did not answer.");
  },
};

function FilteredTree(props: { tree: TreeProps }) {
  const [query, setQuery] = createSignal("");
  const store = createTree();
  const found = () => filterTreeData(props.tree.data, query());
  return (
    <Stack>
      <TextInput
        label="Find a file"
        value={query()}
        onInput={(event) => {
          setQuery(event.currentTarget.value);
          store.setExpandedState(getTreeExpandedState(props.tree.data, "*"));
        }}
      />
      <Tree {...props.tree} data={found()} store={store} />
    </Stack>
  );
}

export const FiltersItsData: Story = {
  render: (args) => <FilteredTree tree={args} />,
  play: async ({ canvas, canvasElement }) => {
    await userEvent.type(canvas.getByRole("textbox", { name: "Find a file" }), "card");
    await waitFor(() =>
      expect(shownValues(canvasElement)).toEqual([
        "src",
        "src/components",
        "src/components/Card.tsx",
      ]),
    );
  },
};

function DrivenTree(props: { tree: TreeProps }) {
  const store = createTree({ initialSelectedState: ["src/components/Card.tsx"] });
  return (
    <Stack align="flex-start">
      <Button.Group>
        <Button onClick={() => store.expandAllNodes()}>Expand all</Button>
        <Button onClick={() => store.collapseAllNodes()}>Collapse all</Button>
        <Button onClick={() => store.scrollTo("src/components/Card.tsx")}>Show the selected</Button>
      </Button.Group>
      <div style={{ height: "120px", width: "240px", overflow: "auto" }}>
        <Tree {...props.tree} store={store} />
      </div>
    </Stack>
  );
}

export const DrivenFromOutside: Story = {
  render: (args) => <DrivenTree tree={args} />,
  play: async ({ canvas, canvasElement }) => {
    const button = (name: string) => canvas.getByRole("button", { name });
    await userEvent.click(button("Expand all"));
    await expect(shownValues(canvasElement)).toHaveLength(7);
    await userEvent.click(button("Collapse all"));
    await expect(shownValues(canvasElement)).toHaveLength(3);
    await userEvent.click(button("Show the selected"));
    await drawnUntil(
      () => isVisible(nodeOf(canvasElement, "src/components/Card.tsx")),
      "the selected node is still not visible",
    );
  },
};

export const Folders: Story = {
  args: { renderNode: (row) => <FolderRow row={row} />, withLines: true, selectOnClick: true },
};
