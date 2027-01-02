import { createSignal, Show } from "solid-js";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import type * as Library from "#/src/index.ts";
import { library, shown } from "#/tests/popover-pages.tsx";
import { files, treePage } from "#/tests/tree-pages.tsx";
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

const button = "src/components/Button.tsx";
const everyNode = library.getTreeExpandedState(files, "*");
const low = { height: "60px", overflow: "auto" } as const;
const late: Library.TreeNodeData = { value: "late", label: "late" };

const openPage = (tree: Partial<Library.TreeProps> = {}) =>
  treePage({ store: { initialExpandedState: everyNode }, tree: { style: low, ...tree } });
const closedPage = (tree: Partial<Library.TreeProps> = {}) =>
  treePage({ tree: { style: low, ...tree } });

const edgesOf = (page: ReturnType<typeof treePage>, element: HTMLElement) => {
  const box = element.getBoundingClientRect();
  const root = page.root().getBoundingClientRect();
  return { top: Math.round(box.top - root.top), bottom: Math.round(root.bottom - box.bottom) };
};

test("scrollTo brings the row of an open node where it is asked to, or no further than it takes", () => {
  using page = openPage();
  const row = () => edgesOf(page, page.labelOf("src/components"));
  page.store.scrollTo("src/components");
  expect(row().bottom).toBe(0);
  page.store.scrollTo("src/components", { block: "start" });
  expect(row().top).toBe(0);
  page.root().scrollTop = page.root().scrollHeight;
  page.store.scrollTo("src/components", { block: "end" });
  expect(row().bottom).toBe(0);
  using closed = closedPage();
  closed.store.scrollTo("readme.md");
  expect(edgesOf(closed, closed.labelOf("readme.md")).bottom).toBe(0);
});

test("scrollTo brings the whole node into view when renderNode gives its row no elementProps", () => {
  using page = openPage({ renderNode: (row) => <span>{row.node.label}</span> });
  page.store.scrollTo("src/components", { block: "start" });
  expect(edgesOf(page, page.get("src/components")).top).toBe(0);
});

test("scrollTo scrolls as it is told to", () => {
  using page = openPage();
  const scrolled = vi.spyOn(page.labelOf("readme.md"), "scrollIntoView");
  page.store.scrollTo("readme.md", { behavior: "smooth", block: "center" });
  expect(scrolled.mock.calls).toEqual([[{ behavior: "smooth", block: "center" }]]);
});

test("scrollTo waits for a node that the page has yet to show, in the document or not, and then scrolls once", async () => {
  for (const keepMounted of [false, true]) {
    using page = closedPage({ keepMounted });
    page.store.expandParents(button);
    page.store.scrollTo(button, { block: "start" });
    await page.settled();
    expect(edgesOf(page, page.labelOf(button)).top).toBe(0);
  }
  using page = openPage();
  page.store.scrollTo("readme.md");
  expect(page.root().scrollTop).toBeGreaterThan(0);
  page.root().scrollTop = 0;
  page.store.collapse("package.json");
  await page.settled();
  expect(page.root().scrollTop).toBe(0);
});

test("scrollTo with autoExpand off opens no node, and does not scroll once the node shows or comes", async () => {
  using page = closedPage();
  page.store.scrollTo(button, { autoExpand: false });
  await page.settled();
  expect(page.values()).toEqual(["src", "package.json", "readme.md"]);
  page.store.expandParents(button);
  await page.settled();
  expect(page.root().scrollTop).toBe(0);
  page.store.scrollTo("late", { autoExpand: false });
  await page.setProps({ data: [...files, late] });
  expect(page.root().scrollTop).toBe(0);
});

test("scrollTo waits for a node that the data lacks until the data changes, and no longer", async () => {
  using page = closedPage();
  page.store.scrollTo("late", { block: "end" });
  await page.setProps({ data: [...files, { value: "lib", label: "lib", children: [late] }] });
  expect(page.get("lib").getAttribute("aria-expanded")).toBe("true");
  expect(edgesOf(page, page.labelOf("late")).bottom).toBe(0);
  using other = closedPage();
  other.store.scrollTo("late");
  await other.setProps({ data: [...files, { value: "lib", label: "lib" }] });
  await other.setProps({ data: [...files, late] });
  expect(other.find("late")).not.toBeNull();
  expect(other.root().scrollTop).toBe(0);
});

test("a node that leaves the data before scrollTo reaches it is not scrolled to", async () => {
  using page = closedPage();
  page.store.scrollTo(button);
  await page.setProps({ data: files.slice(1) });
  expect(page.values()).toEqual(["package.json", "readme.md"]);
  expect(page.root().scrollTop).toBe(0);
});

test("a hidden tree scrolls at its first change once it shows", async () => {
  using page = openPage();
  page.host.hidden = true;
  page.store.scrollTo("readme.md");
  page.store.collapse("readme.md");
  await page.settled();
  page.host.hidden = false;
  expect(page.root().scrollTop).toBe(0);
  page.store.collapse("package.json");
  await page.settled();
  expect(page.root().scrollTop).toBeGreaterThan(0);
});

function twoTrees() {
  const [first, setFirst] = createSignal(false);
  const [second, setSecond] = createSignal(false);
  let made: Library.TreeStore | undefined;
  const page = shown(() => {
    const store = library.createTree({ initialExpandedState: everyNode });
    made = store;
    const tree = (label: string) => (
      <library.Tree data={files} store={store} aria-label={label} style={low} />
    );
    return (
      <>
        <Show when={first()}>{tree("First")}</Show>
        <Show when={second()}>{tree("Second")}</Show>
      </>
    );
  });
  if (made === undefined) throw new Error("the page made no store.");
  const settle = () => new Promise((resolve) => setTimeout(resolve));
  return {
    store: made,
    scrolled: (label: string) =>
      page.host.querySelector(`[role="tree"][aria-label="${label}"]`)?.scrollTop ?? 0,
    show: async (isFirst: boolean, isSecond: boolean) => {
      setFirst(isFirst);
      setSecond(isSecond);
      await settle();
    },
    [Symbol.dispose]: page[Symbol.dispose],
  };
}

test("a tree that comes, or comes back, scrolls to the node asked for while there was none", async () => {
  using page = twoTrees();
  page.store.initialize(files);
  page.store.scrollTo("readme.md");
  page.store.applyPendingScroll();
  await page.show(true, false);
  expect(page.scrolled("First")).toBeGreaterThan(0);
  await page.show(false, false);
  page.store.scrollTo("readme.md");
  await page.show(true, false);
  expect(page.scrolled("First")).toBeGreaterThan(0);
});

test("the tree that shares its store with one that leaves still scrolls", async () => {
  using page = twoTrees();
  await page.show(true, false);
  await page.show(true, true);
  await page.show(false, true);
  page.store.scrollTo("readme.md");
  expect(page.scrolled("Second")).toBeGreaterThan(0);
});
