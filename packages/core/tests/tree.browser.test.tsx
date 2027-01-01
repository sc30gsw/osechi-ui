import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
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
  expect(page.labelOf("package.json").hasAttribute("data-drag-over")).toBe(false);
  expect(dropped).toEqual([]);
  await page.press("ArrowUp", { ctrlKey: true });
  await page.press("Enter");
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

test("with no onScrollToIndex a key that moves to a row that is not rendered leaves the focus", async () => {
  const errors: string[] = [];
  const told = (event: ErrorEvent) => {
    event.preventDefault();
    errors.push(event.message);
  };
  window.addEventListener("error", told);
  onTestFinished(() => window.removeEventListener("error", told));
  using page = flatPage({ window: 2, node: { onScrollToIndex: undefined } });
  page.get("src").focus();
  await page.press("End");
  expect(page.focused()).toBe("src");
  expect(errors).toEqual([]);
});

test("a key whose default the app prevents moves nothing in a FlatTreeNode", async () => {
  using page = flatPage({ node: { onKeyDown: (event) => event.preventDefault() } });
  page.get("src").focus();
  await page.press("End");
  expect(page.focused()).toBe("src");
});

test("a FlatTreeNode is busy while its children load", async () => {
  const load = Promise.withResolvers<void>();
  using page = flatPage({
    data: [{ value: "remote", label: "remote", hasChildren: true }],
    store: { onLoadChildren: () => load.promise },
  });
  await page.click("remote");
  expect(page.get("remote").getAttribute("aria-busy")).toBe("true");
  load.resolve();
  await page.settled();
  expect(page.get("remote").hasAttribute("aria-busy")).toBe(false);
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

test("Tab reaches the row that the app selects in a tree of FlatTreeNode", async () => {
  using page = flatPage();
  await page.settled();
  expect(page.tabStops()).toEqual(["src"]);
  page.store.select("readme.md");
  await page.settled();
  expect(page.tabStops()).toEqual(["readme.md"]);
});

test("renderNode of a FlatTreeNode is given its level, its store and whether it is open and has children", async () => {
  using page = flatPage({
    store: { initialExpandedState: { src: true }, initialSelectedState: ["src"] },
    node: {
      renderNode: (row) => (
        <span>
          {JSON.stringify([
            row.level,
            row.expanded,
            row.hasChildren,
            row.store.selectedState().length,
          ])}
        </span>
      ),
    },
  });
  await page.settled();
  expect(page.get("src").textContent).toBe("[1,true,true,1]");
  expect(page.get("src/index.ts").textContent).toBe("[2,false,false,1]");
});
