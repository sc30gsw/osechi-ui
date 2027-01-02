import { afterEach, beforeEach, expect, onTestFinished, test, vi } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { framesDrawn } from "#/tests/moments.ts";
import { files, flatPage, treePage } from "#/tests/tree-pages.tsx";
import { library } from "#/tests/popover-pages.tsx";
import type * as Library from "#/src/index.ts";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

test("a press expands and collapses a node, and its children come and go", async () => {
  using page = treePage();
  expect(page.values()).toEqual(["src", "package.json", "readme.md"]);
  expect(page.get("src").getAttribute("aria-expanded")).toBe("false");
  await page.click("src");
  expect(page.values()).toEqual([
    "src",
    "src/components",
    "src/index.ts",
    "package.json",
    "readme.md",
  ]);
  expect(page.get("src").getAttribute("aria-expanded")).toBe("true");
  expect(page.get("src/index.ts").getAttribute("aria-level")).toBe("2");
  expect(page.get("src/index.ts").hasAttribute("aria-expanded")).toBe(false);
  await page.click("src");
  expect(page.values()).toEqual(["src", "package.json", "readme.md"]);
});

test("the arrow keys, Home and End move the focus, open and close nodes, and leave one tab stop", async () => {
  using page = treePage();
  expect(page.tabStops()).toEqual(["src"]);
  page.get("src").focus();
  await page.press("ArrowRight");
  expect(page.store.getExpandedState()).toMatchObject({ src: true });
  expect(page.focused()).toBe("src");
  await page.press("ArrowRight");
  expect(page.focused()).toBe("src/components");
  await page.press("ArrowDown");
  expect(page.focused()).toBe("src/index.ts");
  expect(page.tabStops()).toEqual(["src/index.ts"]);
  await page.press("ArrowLeft");
  expect(page.focused()).toBe("src");
  await page.press("End");
  expect(page.focused()).toBe("readme.md");
  await page.press("Home");
  expect(page.focused()).toBe("src");
  await page.press("ArrowLeft");
  expect(page.values()).toEqual(["src", "package.json", "readme.md"]);
});

test("Enter and Space do what the props say, and Space checks with checkOnSpace", async () => {
  using page = treePage({
    tree: { expandOnSpace: false, checkOnSpace: true, selectOnClick: true },
  });
  page.get("src").focus();
  expect(page.get("src").getAttribute("aria-checked")).toBe("false");
  await page.press(" ");
  expect(page.store.getExpandedState().src).toBe(false);
  expect(page.get("src").getAttribute("aria-checked")).toBe("true");
  await page.press("Enter");
  expect(page.store.getExpandedState().src).toBe(true);
  expect(page.store.getSelectedState()).toEqual(["src"]);
  expect(page.get("src").getAttribute("aria-selected")).toBe("true");
  page.get("src/index.ts").focus();
  await page.press(" ");
  expect(page.get("src").getAttribute("aria-checked")).toBe("mixed");
});

test("Shift with a press and with the arrow keys selects a range, and a press outside clears it", async () => {
  using page = treePage({
    store: { multiple: true },
    tree: { selectOnClick: true, clearSelectionOnOutsideClick: true },
  });
  await page.click("src");
  await page.click("package.json", { shiftKey: true });
  expect(page.store.getSelectedState()).toEqual([
    "src",
    "src/components",
    "src/index.ts",
    "package.json",
  ]);
  expect(page.root().getAttribute("aria-multiselectable")).toBe("true");
  await page.press("ArrowDown", { shiftKey: true });
  expect(page.store.getSelectedState()).toHaveLength(5);
  for (const type of ["pointerdown", "pointerup"]) {
    document.body.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1 }));
  }
  await page.settled();
  expect(page.store.getSelectedState()).toEqual([]);
});

test("without multiple, every node the app selects shows as selected, and a press leaves one", async () => {
  using page = treePage({
    store: { initialSelectedState: ["package.json"] },
    tree: { selectOnClick: true },
  });
  const selected = () =>
    page.values().filter((value) => page.get(value ?? "").getAttribute("aria-selected") === "true");
  page.store.setSelectedState((previous) => [...previous, "readme.md"]);
  await page.settled();
  expect(selected()).toEqual(["package.json", "readme.md"]);
  expect(page.root().getAttribute("aria-multiselectable")).toBe("true");
  await page.click("src");
  expect(selected()).toEqual(["src"]);
  expect(page.root().hasAttribute("aria-multiselectable")).toBe(false);
});

test("keepMounted keeps the nodes of a collapsed node in the document, hidden", async () => {
  using page = treePage({ tree: { keepMounted: true } });
  expect(page.get("src/index.ts").checkVisibility()).toBe(false);
  await page.click("src");
  expect(page.get("src/index.ts").checkVisibility()).toBe(true);
  await page.click("src");
  expect(page.get("src/index.ts").checkVisibility()).toBe(false);
});

test("children load when a node opens, show a loader meanwhile, and a failure is told", async () => {
  const loads: { value: string; done: () => void; fail: (error: Error) => void }[] = [];
  using page = treePage({
    store: {
      onLoadChildren: (value) =>
        new Promise((done, fail) => {
          loads.push({ value, done, fail });
        }),
    },
    tree: { data: [{ value: "remote", label: "remote", hasChildren: true }] },
  });
  await page.click("remote");
  expect(loads.map(({ value }) => value)).toEqual(["remote"]);
  expect(page.get("remote").getAttribute("aria-busy")).toBe("true");
  expect(page.get("remote").querySelector('[role="group"]')).not.toBeNull();
  loads[0]?.fail(new Error("offline"));
  await page.settled();
  expect(page.store.getNodeLoadError("remote")?.message).toBe("offline");
  expect(page.get("remote").hasAttribute("aria-busy")).toBe(false);
  await page.click("remote");
  await page.click("remote");
  expect(loads).toHaveLength(2);
  await page.setProps({
    data: [{ value: "remote", label: "remote", children: [{ value: "a", label: "a" }] }],
  });
  loads[1]?.done();
  await page.settled();
  expect(page.values()).toEqual(["remote", "a"]);
});

test("scrollTo opens the nodes above a node and scrolls to its row", async () => {
  using page = treePage({ tree: { style: { height: "80px", overflow: "auto" } } });
  page.store.scrollTo("src/components/Button.tsx", { block: "end" });
  await page.settled();
  const row = page.labelOf("src/components/Button.tsx").getBoundingClientRect();
  const root = page.root().getBoundingClientRect();
  expect(page.root().scrollTop).toBeGreaterThan(0);
  expect(Math.abs(row.bottom - root.bottom)).toBeLessThan(1);
});

test("scrollTo with autoExpand off scrolls to a node whose parents are open already", async () => {
  using page = treePage({
    store: { initialExpandedState: { src: true, "src/components": true } },
    tree: { style: { height: "80px", overflow: "auto" } },
  });
  await page.settled();
  page.store.scrollTo("src/components/Button.tsx", { block: "end", autoExpand: false });
  const row = page.labelOf("src/components/Button.tsx").getBoundingClientRect();
  expect(page.root().scrollTop).toBeGreaterThan(0);
  expect(Math.abs(row.bottom - page.root().getBoundingClientRect().bottom)).toBeLessThan(1);
});

test("a node is dragged and dropped on another, with the place marked, and a refused place is not", async () => {
  const dropped: unknown[] = [];
  using page = treePage({
    tree: {
      onDragDrop: (payload) => dropped.push(payload),
      allowDrop: ({ targetNode }) => targetNode !== "package.json",
    },
  });
  const drag = async (type: string, value: string, at = 0.9) => {
    const label = page.labelOf(value);
    const { top, height } = label.getBoundingClientRect();
    const event = new DragEvent(type, {
      bubbles: true,
      cancelable: true,
      clientY: top + height * at,
      dataTransfer: new DataTransfer(),
    });
    label.dispatchEvent(event);
    await page.settled();
    return event.defaultPrevented;
  };
  expect(page.labelOf("readme.md").draggable).toBe(true);
  await drag("dragstart", "readme.md");
  expect(await drag("dragover", "package.json")).toBe(false);
  expect(page.labelOf("package.json").hasAttribute("data-drag-over")).toBe(false);
  expect(await drag("dragover", "src", 0.5)).toBe(true);
  expect(page.labelOf("src").getAttribute("data-drag-over")).toBe("inside");
  await drag("drop", "src", 0.5);
  await drag("dragend", "readme.md");
  expect(dropped).toEqual([{ draggedNode: "readme.md", targetNode: "src", position: "inside" }]);
  expect(page.labelOf("src").hasAttribute("data-drag-over")).toBe(false);
});

test("Control with an arrow key picks a node up, Enter drops it, Escape cancels, and each is told", async () => {
  const dropped: unknown[] = [];
  using page = treePage({ tree: { onDragDrop: (payload) => dropped.push(payload) } });
  const told = () => page.host.querySelector('[aria-live="assertive"]')?.textContent;
  page.get("readme.md").focus();
  await page.press("ArrowUp", { ctrlKey: true });
  expect(page.labelOf("package.json").getAttribute("data-drag-over")).toBe("before");
  expect(told()).toContain("readme.md");
  await page.press("Escape");
  expect(told()).toBe("Move cancelled, readme.md returned to its original position");
  expect(page.labelOf("package.json").hasAttribute("data-drag-over")).toBe(false);
  expect(dropped).toEqual([]);
  await page.press("ArrowUp", { ctrlKey: true });
  await page.press("Enter");
  expect(told()).toBe("Dropped readme.md before package.json");
  expect(dropped).toEqual([
    { draggedNode: "readme.md", targetNode: "package.json", position: "before" },
  ]);
  expect(page.focused()).toBe("readme.md");
});

test("nodes can be dragged once onDragDrop is given to a tree that is shown", async () => {
  const dropped: unknown[] = [];
  using page = treePage();
  expect(page.labelOf("readme.md").draggable).toBe(false);
  await page.setProps({ onDragDrop: (payload) => dropped.push(payload) });
  expect(page.labelOf("readme.md").draggable).toBe(true);
  page.get("readme.md").focus();
  await page.press("Home", { ctrlKey: true });
  page.get("readme.md").focus();
  await page.press("ArrowUp", { ctrlKey: true });
  await page.press("Enter");
  expect(dropped).toHaveLength(1);
});

test("rows of FlatTreeNode move the focus among each other, open, close and select as Tree does", async () => {
  using page = flatPage({ node: { selectOnClick: true } });
  await page.settled();
  expect(page.values()).toEqual(["src", "package.json", "readme.md"]);
  expect(page.tabStops()).toEqual(["src"]);
  expect(page.get("src").getAttribute("aria-expanded")).toBe("false");
  expect(page.get("readme.md").hasAttribute("aria-expanded")).toBe(false);
  await page.click("src");
  expect(page.get("src").getAttribute("aria-expanded")).toBe("true");
  expect(page.values()).toEqual([
    "src",
    "src/components",
    "src/index.ts",
    "package.json",
    "readme.md",
  ]);
  expect(page.focused()).toBe("src");
  expect(page.get("src").getAttribute("aria-selected")).toBe("true");
  expect(page.get("src/index.ts").getAttribute("aria-posinset")).toBe("2");
  expect(page.get("src/index.ts").getAttribute("aria-setsize")).toBe("2");
  await page.press("ArrowRight");
  expect(page.focused()).toBe("src/components");
  await page.press("End");
  expect(page.focused()).toBe("readme.md");
  expect(page.tabStops()).toEqual(["readme.md"]);
});

test("without flatData the keys move among the rows that are rendered", async () => {
  using page = flatPage({ withFlatData: false });
  page.get("src").focus();
  await page.press("ArrowDown");
  expect(page.focused()).toBe("package.json");
  expect(page.get("src").hasAttribute("aria-setsize")).toBe(false);
});

test("a key that moves to a row that is not rendered asks for it, and the row takes the focus", async () => {
  using page = flatPage({ window: 2 });
  expect(page.values()).toEqual(["src", "package.json"]);
  page.get("src").focus();
  await page.press("End");
  expect(page.scrolled).toEqual([2]);
  await page.settled();
  expect(page.values()).toEqual(["package.json", "readme.md"]);
  expect(page.focused()).toBe("readme.md");
  expect(page.tabStops()).toEqual(["readme.md"]);
});

test("a tree of the same nodes given again keeps what is open", async () => {
  using page = treePage();
  await page.click("src");
  await page.setProps({ data: structuredClone(files) });
  expect(page.get("src").getAttribute("aria-expanded")).toBe("true");
});

const renderedAs =
  (kind: string): Library.RenderTreeNode =>
  (row) => (
    <div {...row.elementProps} data-kind={kind}>
      {row.node.label}
    </div>
  );

test("a renderNode given in place of another renders the rows that are shown", async () => {
  using nested = treePage({ tree: { renderNode: renderedAs("first") } });
  await nested.setProps({ renderNode: renderedAs("second") });
  expect(nested.labelOf("src").dataset.kind).toBe("second");
  using flat = flatPage({ node: { renderNode: renderedAs("first") } });
  await flat.setNode({ renderNode: renderedAs("second") });
  expect(flat.labelOf("src").dataset.kind).toBe("second");
});

test("a node dropped by the keyboard keeps the focus when the app moves it later", async () => {
  const dropped: Library.TreeDragDropPayload[] = [];
  using page = treePage({ tree: { onDragDrop: (payload) => dropped.push(payload) } });
  page.get("package.json").focus();
  await page.press("ArrowRight", { ctrlKey: true });
  expect(page.labelOf("src").getAttribute("data-drag-over")).toBe("inside");
  await page.press("Enter");
  expect(page.focused()).toBe("package.json");
  const [payload] = dropped;
  if (payload === undefined) throw new Error("nothing was dropped.");
  await page.setProps({ data: library.moveTreeNode(files, payload) });
  expect(page.get("package.json").getAttribute("aria-level")).toBe("2");
  expect(page.focused()).toBe("package.json");
});

const [src, packageJson, readme] = files as [
  Library.TreeNodeData,
  Library.TreeNodeData,
  Library.TreeNodeData,
];
const { children = [] } = src;
const index = { value: "src/index.ts", label: "index.ts" };

test.each<[string, string, Library.TreeNodeData[]]>([
  ["among its siblings", "readme.md", [readme, src, packageJson]],
  ["past its siblings", "package.json", [readme, packageJson, src]],
  ["into an open node", "package.json", [{ ...src, children: [...children, packageJson] }, readme]],
  [
    "out of its parent",
    "src/index.ts",
    [{ ...src, children: children.slice(0, 1) }, index, packageJson, readme],
  ],
])("a node that the app moves %s keeps the focus and the tab stop", async (_, value, data) => {
  using page = treePage();
  await page.click("src");
  page.get(value).focus();
  await page.setProps({ data });
  expect(page.focused()).toBe(value);
  expect(page.tabStops()).toEqual([value]);
});

test("a node whose drop the app ignores takes no focus when the data changes later", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  page.get("package.json").focus();
  await page.press("ArrowRight", { ctrlKey: true });
  await page.press("Enter");
  page.get("package.json").blur();
  await page.settled();
  await page.setProps({ data: structuredClone(files) });
  expect(page.focused()).toBeNull();
});

test("a node dropped by its handle needs the handle for the next drag", async () => {
  using page = treePage({
    tree: {
      onDragDrop: () => {},
      withDragHandle: true,
      renderNode: (row) => (
        <div {...row.elementProps}>
          <span {...row.dragHandleProps} data-handle="" />
          {row.node.label}
        </div>
      ),
    },
  });
  const send = async (event: Event, at: Element | null) => {
    at?.dispatchEvent(event);
    await page.settled();
  };
  const dragged = (type: string) =>
    new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer: new DataTransfer() });
  const handle = page.labelOf("readme.md").querySelector("[data-handle]");
  await send(new MouseEvent("mousedown", { bubbles: true }), handle);
  expect(page.labelOf("readme.md").draggable).toBe(true);
  await send(dragged("dragstart"), page.labelOf("readme.md"));
  await send(dragged("dragover"), page.labelOf("src"));
  await send(dragged("drop"), page.labelOf("src"));
  expect(page.labelOf("readme.md").draggable).toBe(false);
});

test("Alt, Control and Command with an arrow key stay the browser's", async () => {
  using page = treePage();
  await page.click("src");
  page.get("src").focus();
  for (const init of [{ altKey: true }, { ctrlKey: true }, { metaKey: true }]) {
    const event = await page.press("ArrowLeft", init);
    expect(event.defaultPrevented).toBe(false);
  }
  expect(page.store.getExpandedState().src).toBe(true);
});

test("expandAllNodes opens the nodes that setExpandedState left out", async () => {
  using page = treePage();
  page.store.setExpandedState({ src: true });
  page.store.expandAllNodes();
  await page.settled();
  expect(page.values()).toContain("src/components/Button.tsx");
});

test("a move by the keyboard names a node without what is hidden, and an undefined label keeps the default", async () => {
  using page = treePage({
    tree: {
      onDragDrop: () => {},
      labels: { dragDropStart: undefined },
      renderNode: (row) => (
        <div {...row.elementProps}>
          <span aria-hidden="true">icon</span>
          {row.node.label}
        </div>
      ),
    },
  });
  page.get("readme.md").focus();
  await page.press("ArrowUp", { ctrlKey: true });
  const told = page.host.querySelector('[aria-live="assertive"]')?.textContent;
  expect(told).toContain("Picked up readme.md.");
  expect(told).toContain("readme.md before package.json");
});

test("a move by the keyboard whose place went with the data is cancelled at Enter", async () => {
  const dropped: unknown[] = [];
  using page = treePage({ tree: { onDragDrop: (payload) => dropped.push(payload) } });
  page.get("src").focus();
  await page.press("ArrowDown", { ctrlKey: true });
  await page.press("End");
  await page.setProps({ data: files.slice(0, 1) });
  await page.press("Enter");
  expect(page.host.querySelector('[aria-live="assertive"]')?.textContent).toBe(
    "Move cancelled, src returned to its original position",
  );
  expect(dropped).toEqual([]);
});

test("a press on a node without children opens nothing, selects nothing without selectOnClick, and stays in the tree", async () => {
  const opened: string[] = [];
  const heard = vi.fn();
  using page = treePage({
    store: { onNodeExpand: (value) => opened.push(value) },
    tree: { onClick: heard },
  });
  await page.click("readme.md");
  expect(opened).toEqual([]);
  expect(page.store.getSelectedState()).toEqual([]);
  expect(heard).not.toHaveBeenCalled();
});

test("a key that the tree takes does nothing else, and Space is the browser's when it neither opens nor checks", async () => {
  const heard = vi.fn();
  using page = treePage({ tree: { onKeyDown: ({ key }) => heard(key) } });
  page.get("src").focus();
  for (const key of ["ArrowDown", "ArrowUp", "Enter", " "]) {
    expect((await page.press(key)).defaultPrevented).toBe(true);
  }
  expect(page.store.getCheckedState()).toEqual([]);
  expect(heard).not.toHaveBeenCalled();
  await page.setProps({ expandOnSpace: false });
  expect((await page.press(" ")).defaultPrevented).toBe(false);
  expect(heard.mock.calls).toEqual([[" "]]);
});

test("a key pressed in what a row holds is not the tree's", async () => {
  using page = treePage({
    tree: {
      renderNode: (row) => (
        <div {...row.elementProps}>
          <button type="button">Rename {row.node.value}</button>
        </div>
      ),
    },
  });
  page.labelOf("src").querySelector("button")?.focus();
  expect((await page.press("ArrowRight")).defaultPrevented).toBe(false);
  expect((await page.press("Enter")).defaultPrevented).toBe(false);
  expect(page.store.getExpandedState().src).toBe(false);
});

test("right to left, ArrowLeft opens a node and ArrowRight closes it, and the other keys do the same", async () => {
  using page = treePage();
  page.host.dir = "rtl";
  page.get("src").focus();
  await page.press("ArrowLeft");
  expect(page.store.getExpandedState().src).toBe(true);
  await page.press("ArrowRight");
  expect(page.store.getExpandedState().src).toBe(false);
  await page.press("End");
  expect(page.focused()).toBe("readme.md");
});

test("with multiple, Shift selects a range neither with End nor with allowRangeSelection off", async () => {
  using page = treePage({ store: { multiple: true }, tree: { selectOnClick: true } });
  await page.click("src");
  await page.press("End", { shiftKey: true });
  expect(page.focused()).toBe("readme.md");
  expect(page.store.getSelectedState()).toEqual(["src"]);
  await page.setProps({ allowRangeSelection: false });
  await page.click("package.json", { shiftKey: true });
  expect(page.store.getSelectedState()).toEqual(["src", "package.json"]);
});

test("a key on a row that flatData lacks moves no focus", async () => {
  const flatData = library.flattenTreeData(files, {}).slice(1);
  using page = flatPage({ node: { flatData } });
  page.get("src").focus();
  await page.press("ArrowDown");
  await page.press("ArrowRight");
  expect(page.focused()).toBe("src");
  expect(page.store.getExpandedState().src).toBe(false);
});

test("a loader shows only in an open node without children, where its children go", async () => {
  let done = () => {};
  const onLoadChildren = () => new Promise<void>((resolve) => (done = resolve));
  const readme = { value: "readme.md", label: "readme.md" };
  using page = treePage({
    store: { onLoadChildren },
    tree: { data: [{ value: "remote", label: "remote", hasChildren: true }, readme] },
  });
  const groups = (value: string) => [
    ...page.get(value).querySelectorAll<HTMLElement>('[role="group"]'),
  ];
  const indentOf = (row: Element | null | undefined) =>
    row instanceof HTMLElement ? getComputedStyle(row).paddingInlineStart : "none";
  page.store.expandAllNodes();
  await page.settled();
  expect(groups("readme.md")).toEqual([]);
  expect(groups("remote")).toHaveLength(1);
  const loaderIndent = indentOf(groups("remote")[0]?.querySelector('[role="none"] > div'));
  await page.click("remote");
  expect(page.get("remote").getAttribute("aria-busy")).toBe("true");
  expect(groups("remote")).toEqual([]);
  await page.click("remote");
  await page.setProps({
    data: [
      { value: "remote", label: "remote", children: [{ value: "first", label: "first" }] },
      readme,
    ],
  });
  done();
  await page.settled();
  expect(indentOf(page.labelOf("first"))).toBe(loaderIndent);
  page.store.invalidateNode("remote");
  await page.click("remote");
  await page.click("remote");
  expect(page.get("remote").getAttribute("aria-busy")).toBe("true");
  expect(groups("remote")).toHaveLength(1);
});

const told: Library.RenderTreeNode = (row) => (
  <div {...row.elementProps}>
    {[
      row.node.value,
      `level ${row.level}`,
      row.isRoot && "root",
      row.hasChildren && "branch",
      row.expanded && "expanded",
      row.selected && "selected",
      row.isLoading && "loading",
      row.loadError?.message,
      `${row.store.selectedState().length} selected`,
      row.dragHandleProps && "handle",
    ]
      .filter(Boolean)
      .join(", ")}
  </div>
);

test("renderNode is told of the place and the state of a row as they change, in Tree and in FlatTreeNode", async () => {
  const data = [
    { value: "src", label: "src", children: [{ value: "remote", label: "", hasChildren: true }] },
  ];
  for (const open of [
    (store: Library.TreeStoreOptions) => treePage({ store, tree: { data, renderNode: told } }),
    (store: Library.TreeStoreOptions) => flatPage({ store, data, node: { renderNode: told } }),
  ]) {
    let fail: (error: Error) => void = () => {};
    const onLoadChildren = () => new Promise<void>((_, reject) => (fail = reject));
    using page = open({ onLoadChildren });
    await page.settled();
    expect(page.labelOf("src").textContent).toBe("src, level 1, root, branch, 0 selected");
    page.store.expand("src");
    page.store.select("src");
    await page.settled();
    expect(page.labelOf("src").textContent).toBe(
      "src, level 1, root, branch, expanded, selected, 1 selected",
    );
    page.store.expand("remote");
    await page.settled();
    const remote = "remote, level 2, branch, expanded";
    expect(page.labelOf("remote").textContent).toBe(`${remote}, loading, 1 selected`);
    fail(new Error("offline"));
    await page.settled();
    expect(page.labelOf("remote").textContent).toBe(`${remote}, offline, 1 selected`);
  }
});

test("with checkStrictly a node is checked by itself, and uncheckAllNodes leaves none", () => {
  using page = treePage({
    store: { checkStrictly: true, initialCheckedState: ["src", "readme.md", "gone", "lazy"] },
    tree: { data: [...files, { value: "lazy", label: "lazy", hasChildren: true }] },
  });
  const checked = (value: string, hasChildren: boolean) => ({
    checked: true,
    indeterminate: false,
    value,
    hasChildren,
  });
  expect(page.store.getCheckedNodes()).toEqual([
    checked("src", true),
    checked("readme.md", false),
    checked("gone", false),
    checked("lazy", true),
  ]);
  expect(page.store.isNodeChecked("src")).toBe(true);
  expect(page.store.isNodeChecked("src/index.ts")).toBe(false);
  page.store.uncheckAllNodes();
  expect(page.store.getCheckedState()).toEqual([]);
});

test.each([
  { given: ["src/components"], told: [["src/components/Button.tsx"]] },
  { given: ["readme.md"], told: [] },
])("a tree that starts with $given checked tells the app $told", ({ given, told }) => {
  const heard: string[][] = [];
  using page = treePage({
    store: { initialCheckedState: given, onCheckedStateChange: (values) => heard.push(values) },
  });
  expect(heard).toEqual(told);
  expect(page.store.getCheckedState()).toEqual(told[0] ?? given);
});

test("a move by the keyboard is cancelled when a node inside the moved one takes the keys", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  await page.click("src");
  page.get("src").focus();
  await page.press("ArrowDown", { ctrlKey: true });
  expect(page.labelOf("src").hasAttribute("data-dragging")).toBe(true);
  page.get("src/components").focus();
  await page.press("ArrowDown");
  expect(page.labelOf("src").hasAttribute("data-dragging")).toBe(false);
  expect(page.focused()).toBe("src/index.ts");
});

function draggingIn(page: ReturnType<typeof treePage>, dataTransfer?: DataTransfer) {
  const heard: string[] = [];
  const types = ["dragstart", "dragover", "dragleave", "drop", "dragend"];
  for (const type of types) page.host.addEventListener(type, () => heard.push(type));
  return {
    heard,
    isLifted: (value: string) => page.labelOf(value).hasAttribute("data-dragging"),
    markOn: (value: string) => page.labelOf(value).getAttribute("data-drag-over"),
    send: async (type: string, value: string, relatedTarget: Element | null = null) => {
      const label = page.labelOf(value);
      const { top, height } = label.getBoundingClientRect();
      const event = new DragEvent(type, {
        bubbles: true,
        cancelable: true,
        clientY: top + height / 2,
        relatedTarget,
        ...(dataTransfer === undefined ? {} : { dataTransfer }),
      });
      label.dispatchEvent(event);
      await page.settled();
      return event.defaultPrevented;
    },
  };
}

test("a dragged node carries its value, and its row is lifted from the next frame to the end of the drag", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  const dataTransfer = new DataTransfer();
  const { send, isLifted } = draggingIn(page, dataTransfer);
  await send("dragstart", "readme.md");
  expect(dataTransfer.getData("text/plain")).toBe("readme.md");
  await expect.poll(() => isLifted("readme.md")).toBe(true);
  await send("dragover", "src");
  expect(isLifted("readme.md"), "over another node").toBe(true);
  await send("dragend", "readme.md");
  expect(isLifted("readme.md"), "at the end").toBe(false);
});

test("the browser is told that the drag of a node moves it", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  const allowed = new Set<string>();
  const read = ({ dataTransfer }: DragEvent) => allowed.add(dataTransfer?.effectAllowed ?? "");
  document.addEventListener("dragover", read, { capture: true });
  onTestFinished(() => document.removeEventListener("dragover", read, { capture: true }));
  await userEvent.dragAndDrop(page.labelOf("readme.md"), page.labelOf("src"));
  expect([...allowed]).toEqual(["move"]);
});

test("a drag that ends before the next frame lifts no row", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  const { send, isLifted } = draggingIn(page);
  await Promise.all([send("dragstart", "readme.md"), send("dragend", "readme.md")]);
  await framesDrawn();
  expect(isLifted("readme.md")).toBe(false);
});

test("the drag of a node stays in its tree, and a drag from elsewhere passes through it", async () => {
  const dropped: unknown[] = [];
  using page = treePage({ tree: { onDragDrop: (payload) => dropped.push(payload) } });
  const { heard, send, markOn } = draggingIn(page);
  expect(await send("dragover", "src"), "from elsewhere").toBe(false);
  expect(await send("drop", "src"), "from elsewhere").toBe(false);
  expect(heard.splice(0)).toEqual(["dragover", "drop"]);
  await send("dragstart", "readme.md");
  expect(await send("dragover", "src")).toBe(true);
  expect(markOn("src")).toBe("inside");
  expect(await send("drop", "src")).toBe(true);
  expect(heard).toEqual([]);
  expect(dropped).toEqual([{ draggedNode: "readme.md", targetNode: "src", position: "inside" }]);
});

test("the mark on a row stays while the pointer moves inside the row, and goes once it leaves it", async () => {
  const renderNode: Library.RenderTreeNode = (row) => (
    <div {...row.elementProps}>
      <span>{row.node.label}</span>
    </div>
  );
  using page = treePage({ tree: { onDragDrop: () => {}, renderNode } });
  const { send, markOn } = draggingIn(page);
  await send("dragstart", "readme.md");
  await send("dragover", "src");
  await send("dragleave", "src", page.labelOf("src").querySelector("span"));
  expect(markOn("src"), "inside").toBe("inside");
  await send("dragleave", "src", page.labelOf("package.json"));
  expect(markOn("src"), "on another row").toBeNull();
});

test.each([
  { says: "no onDragDrop", tree: {} },
  { says: "a handle that is not held", tree: { onDragDrop: () => {}, withDragHandle: true } },
])("with $says a drag of something in a row is not one of its node", async ({ tree }) => {
  using page = treePage({ tree });
  const dataTransfer = new DataTransfer();
  await draggingIn(page, dataTransfer).send("dragstart", "readme.md");
  expect(dataTransfer.types).toEqual([]);
  expect(page.get("readme.md").hasAttribute("data-dragging")).toBe(false);
});

const toldIn = (page: ReturnType<typeof treePage>) =>
  page.host.querySelector('[aria-live="assertive"]')?.textContent;

test("a move by the keyboard names a node by its aria-label, or by its row without the nodes in it", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  await page.click("src");
  page.get("readme.md").setAttribute("aria-label", "Read me");
  page.get("src").focus();
  await page.press("ArrowDown", { ctrlKey: true });
  expect(toldIn(page)).toContain("Picked up src.");
  expect(toldIn(page)).toContain("src before Read me");
});

test("each step of a move by the keyboard is told and scrolled to, and a key that leads nowhere leaves the last one told", async () => {
  const data = Array.from({ length: 30 }, (_, index) => ({
    value: `n${index}`,
    label: ` node ${index} `,
  }));
  using page = treePage({
    tree: { data, onDragDrop: () => {}, style: { "max-height": "90px", overflow: "auto" } },
  });
  expect(toldIn(page)).toBe("");
  page.get("n0").focus();
  await page.press("ArrowLeft", { ctrlKey: true });
  expect(toldIn(page), "picked up, with no place to the left").toBe(
    "Picked up node 0. Use arrow keys to move, Enter to drop, Escape to cancel.",
  );
  await page.press("End");
  expect(toldIn(page)).toBe("node 0 after node 29");
  const [row, root] = [page.labelOf("n29"), page.root()].map((each) =>
    each.getBoundingClientRect(),
  );
  expect(row.bottom).toBeLessThanOrEqual(root.bottom + 1);
  await page.press("Home");
  const first = page.labelOf("n1").getBoundingClientRect();
  expect(Math.abs(first.top - page.root().getBoundingClientRect().top)).toBeLessThan(1);
  const last = toldIn(page);
  await page.press("Home");
  expect(toldIn(page)).toBe(last);
  const { scrollTop } = page.root();
  await page.press("ArrowDown");
  expect(page.root().scrollTop, "a place in view").toBe(scrollTop);
  await page.press("End");
  await page.press("Enter");
  expect(toldIn(page)).toBe("Dropped node 0 after node 29");
  await page.press("ArrowDown", { ctrlKey: true });
  expect(toldIn(page)).toContain("Escape to cancel. node 0 before node 2");
});

test("only Control or Command with an arrow key picks a node up, and a move takes every key but Tab", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  const isMoved = (value: string) => page.labelOf(value).hasAttribute("data-dragging");
  page.get("src").focus();
  await page.press("ArrowDown");
  expect(page.focused(), "with no other key").toBe("package.json");
  for (const other of [{ altKey: true }, { shiftKey: true }]) {
    await page.press("ArrowDown", { ctrlKey: true, ...other });
    expect(isMoved("package.json")).toBe(false);
  }
  page.get("package.json").focus();
  const picked = await page.press("ArrowUp", { metaKey: true });
  expect(picked.defaultPrevented).toBe(true);
  expect(isMoved("package.json")).toBe(true);
  expect((await page.press("ArrowDown")).defaultPrevented).toBe(true);
  expect((await page.press("Tab")).defaultPrevented).toBe(false);
});

test("keys pressed in a field of a row move no node", async () => {
  const renderNode: Library.RenderTreeNode = (row) => (
    <div {...row.elementProps}>
      <input aria-label={row.node.value} />
    </div>
  );
  using page = treePage({ tree: { onDragDrop: () => {}, renderNode } });
  page.labelOf("readme.md").querySelector("input")?.focus();
  const event = await page.press("ArrowUp", { ctrlKey: true });
  expect(event.defaultPrevented).toBe(false);
  expect(page.get("readme.md").hasAttribute("data-dragging")).toBe(false);
});

test("a move by the keyboard goes on when the focus comes back from a node inside the moved one", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  await page.click("src");
  page.get("src").focus();
  await page.press("ArrowDown", { ctrlKey: true });
  page.get("src/components").focus();
  page.get("src").focus();
  await page.settled();
  expect(page.labelOf("src").hasAttribute("data-dragging")).toBe(true);
});

test("scrollTo a node that the data does not hold yet opens the nodes above it once it comes", async () => {
  using page = treePage();
  page.store.scrollTo("guide");
  await page.settled();
  const guide = { value: "guide", label: "guide.md" };
  await page.setProps({ data: [...files, { value: "docs", label: "docs", children: [guide] }] });
  expect(page.store.expandedState()["docs"]).toBe(true);
});
