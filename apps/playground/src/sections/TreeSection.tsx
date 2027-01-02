import {
  Button,
  Checkbox,
  createTree,
  filterTreeData,
  FlatTreeNode,
  flattenTreeData,
  getTreeExpandedState,
  Group,
  mergeAsyncChildren,
  moveTreeNode,
  Stack,
  TextInput,
  Tree,
  type RenderTreeNode,
  type TreeNodeData,
} from "@osechi/core";
import { createMemo, createSignal, For, onSettled, Show } from "solid-js";
import { refOf } from "#/src/ref-of.ts";
import { Readout } from "#/src/Readout.tsx";
import { placeOnPage } from "#/src/section-order.ts";
import { createToggles, ToggleButtons } from "#/src/toggles.tsx";

const toggles = [
  "Lines",
  "Select on press",
  "Checkboxes",
  "Drag by a handle",
  "Keep closed nodes",
  "Wide levels",
] as const;

type Toggle = (typeof toggles)[number];

const project: TreeNodeData[] = [
  {
    value: "src",
    label: "src",
    children: [
      {
        value: "src/components",
        label: "components",
        children: [
          { value: "src/components/Button.tsx", label: "Button.tsx" },
          { value: "src/components/Card.tsx", label: "Card.tsx" },
        ],
      },
      { value: "src/index.ts", label: "index.ts" },
    ],
  },
  { value: "node_modules", label: "node_modules", hasChildren: true },
  { value: "package.json", label: "package.json" },
  { value: "readme.md", label: "readme.md" },
];

const listed = (values: readonly string[]) => values.join(", ") || "none";

const aMoment = (ms = 200) => new Promise((resolve) => setTimeout(resolve, ms));

function FileTree() {
  const { has, flip } = createToggles<Toggle>(["Lines"]);
  const [data, setData] = createSignal(project);
  const tree = createTree({
    initialExpandedState: { src: true },
    multiple: true,
    onLoadChildren: async (value) => {
      await aMoment();
      setData((before) =>
        mergeAsyncChildren(before, value, [{ value: `${value}/solid-js`, label: "solid-js" }]),
      );
    },
  });
  const renderFile: RenderTreeNode = (row) => (
    <div {...row.elementProps}>
      <Show when={row.dragHandleProps}>
        {(handle) => (
          <span data-handle="" {...handle()}>
            ⠿
          </span>
        )}
      </Show>
      <span aria-hidden="true">{row.hasChildren ? (row.expanded ? "▾" : "▸") : "·"}</span>
      <Show when={has("Checkboxes")}>
        <Checkbox.Indicator
          checked={tree.isNodeChecked(row.node.value)}
          indeterminate={tree.isNodeIndeterminate(row.node.value)}
        />
      </Show>
      <span>{row.node.label}</span>
      <Show when={row.isLoading}>
        <span>loading</span>
      </Show>
    </div>
  );
  return (
    <Stack data-testid="tree-project">
      <Tree
        ref={refOf("Tree")}
        aria-label="Project"
        data={data()}
        store={tree}
        renderNode={renderFile}
        withLines={has("Lines")}
        labels={{ dragDropCancel: (name) => `${name} stays where it was` }}
        expandOnClick={!has("Checkboxes")}
        selectOnClick={has("Select on press")}
        allowRangeSelection={has("Select on press")}
        clearSelectionOnOutsideClick={false}
        checkOnSpace={has("Checkboxes")}
        expandOnSpace={!has("Checkboxes")}
        withDragHandle={has("Drag by a handle")}
        keepMounted={has("Keep closed nodes")}
        levelOffset={has("Wide levels") ? 48 : "lg"}
        allowDrop={({ targetNode, position }) =>
          !(targetNode === "node_modules" && position === "inside")
        }
        onDragDrop={(payload) => setData((before) => moveTreeNode(before, payload))}
      />
      <Group>
        <Button onClick={() => tree.expandAllNodes()}>Expand all</Button>
        <Button onClick={() => tree.collapseAllNodes()}>Collapse all</Button>
        <Button
          onClick={() =>
            tree.setExpandedState((previous) =>
              Object.fromEntries(Object.entries(previous).map(([value, open]) => [value, !open])),
            )
          }
        >
          Swap open and closed
        </Button>
        <Button onClick={() => tree.scrollTo("src/components/Card.tsx")}>Go to Card.tsx</Button>
      </Group>
      <Readout label="Selected files" value={listed(tree.selectedState())} />
      <Readout label="Checked files" value={listed(tree.checkedState())} />
      <ToggleButtons names={toggles} has={has} flip={flip} />
    </Stack>
  );
}

function FilteredTree() {
  const [query, setQuery] = createSignal("");
  const tree = createTree();
  return (
    <Stack data-testid="tree-filter">
      <TextInput
        label="Find a file"
        value={query()}
        onInput={(event) => {
          setQuery(event.currentTarget.value);
          tree.setExpandedState(getTreeExpandedState(project, "*"));
        }}
      />
      <Tree aria-label="Found files" data={filterTreeData(project, query())} store={tree} />
    </Stack>
  );
}

const rowHeight = 36;
const shownRows = 8;

const logs: TreeNodeData[] = Array.from({ length: 100 }, (_, day) => ({
  value: `day-${day}`,
  label: `Day ${day}`,
  children: Array.from({ length: 100 }, (_line, line) => ({
    value: `day-${day}/line-${line}`,
    label: `Line ${line}`,
  })),
}));

const renderWithArrow: RenderTreeNode = (row) => (
  <div {...row.elementProps}>
    <span aria-hidden="true">{row.hasChildren ? (row.expanded ? "▾" : "▸") : "·"}</span>
    <span>{row.node.label}</span>
  </div>
);

const albumOf = (name: string, photos: readonly string[]): TreeNodeData => ({
  value: name,
  label: name,
  children: photos.map((photo) => ({ value: `${name}/${photo}`, label: photo })),
});

const albums: TreeNodeData[] = [
  albumOf("Spring", ["Tulips.jpg", "Picnic.jpg"]),
  albumOf("Summer", ["Lake.jpg"]),
  albumOf("Autumn", ["Leaves.jpg"]),
  albumOf("Winter", ["Snow.jpg"]),
  albumOf("Birthdays", ["Balloons.jpg", "Candles.jpg"]),
  albumOf("Ana's wedding", ["Rings.jpg"]),
  albumOf("Ana's dog", ["Walk.jpg"]),
];

const birthdaysWithCake = albumOf("Birthdays", ["Balloons.jpg", "Candles.jpg", "Cake.jpg"]);

function PhotoAlbums() {
  const [data, setData] = createSignal(albums);
  const tree = createTree();
  return (
    <Stack data-testid="tree-albums">
      <Tree
        aria-label="Photo albums"
        data={data()}
        store={tree}
        renderNode={renderWithArrow}
        maw={360}
        style={{ height: "11.25rem", overflow: "auto" }}
        onDragDrop={(payload) => setData((before) => moveTreeNode(before, payload))}
      />
      <Group>
        <Button
          onClick={async () => {
            tree.scrollTo("Birthdays/Cake.jpg");
            await aMoment();
            setData((before) =>
              mergeAsyncChildren(before, "Birthdays", birthdaysWithCake.children ?? []),
            );
          }}
        >
          Upload Cake.jpg to Birthdays
        </Button>
        <Button
          onClick={async () => {
            await aMoment(2000);
            setData((before) => before.filter(({ value }) => !value.startsWith("Ana's")));
          }}
        >
          Ana deletes her albums in 2 seconds
        </Button>
      </Group>
    </Stack>
  );
}

function LongTree() {
  const tree = createTree();
  onSettled(() => tree.initialize(logs));
  const [first, setFirst] = createSignal(0);
  const rows = createMemo(() => flattenTreeData(logs, tree.expandedState()));
  let list: HTMLDivElement | undefined;
  return (
    <Stack data-testid="tree-long">
      <Button onClick={() => tree.expandAllNodes()}>Expand every day</Button>
      <Readout label="Rows in the list" value={rows().length} />
      <div
        ref={(element) => {
          list = element;
        }}
        role="tree"
        data-tree-root=""
        data-with-lines=""
        aria-label="Logs"
        style={{ height: `${rowHeight * shownRows}px`, overflow: "auto" }}
        onScroll={(event) => setFirst(Math.floor(event.currentTarget.scrollTop / rowHeight))}
      >
        <div role="none" style={{ height: `${rows().length * rowHeight}px`, position: "relative" }}>
          <For
            each={rows().slice(first(), first() + shownRows + 1)}
            keyed={(row) => row.node.value}
          >
            {(row, index) => (
              <FlatTreeNode
                node={row().node}
                level={row().level}
                parent={row().parent}
                hasChildren={row().hasChildren}
                expanded={row().expanded}
                linesPath={row().linesPath}
                renderNode={renderWithArrow}
                expandOnClick
                expandOnSpace
                checkOnSpace={false}
                selectOnClick
                ref={(element) => {
                  if (index() === 0) refOf("FlatTreeNode")(element);
                }}
                store={tree}
                flatData={rows()}
                onScrollToIndex={(to) => list?.scrollTo({ top: to * rowHeight })}
                pos="absolute"
                left={0}
                right={0}
                top={(first() + index()) * rowHeight}
              />
            )}
          </For>
        </div>
      </div>
    </Stack>
  );
}

export function TreeSection() {
  return (
    <section id="tree" aria-label="Tree">
      <h2>Tree</h2>
      <Stack gap="xl">
        <FileTree />
        <FilteredTree />
        <PhotoAlbums />
        <LongTree />
      </Stack>
    </section>
  );
}

placeOnPage(TreeSection, 66);
