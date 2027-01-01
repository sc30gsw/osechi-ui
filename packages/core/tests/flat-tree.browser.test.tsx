import { createSignal, flush, For } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { library, shown } from "#/tests/popover-pages.tsx";
import { files, flatPage } from "#/tests/tree-pages.tsx";

test("without flatData the keys follow the order on the page, also for rows that came later", async () => {
  using page = flatPage({ withFlatData: false });
  await page.click("src");
  await page.press("ArrowDown");
  expect(page.focused()).toBe("src/components");
  await page.press("End");
  await page.press("ArrowUp");
  expect(page.focused()).toBe("package.json");
});

test("a key that moves to a row on the page asks for no scroll", async () => {
  using page = flatPage();
  page.get("src").focus();
  await page.press("ArrowDown");
  expect(page.focused()).toBe("package.json");
  expect(page.scrolled).toEqual([]);
});

test("a row that comes after the user went elsewhere leaves the focus there", async () => {
  const button = document.createElement("button");
  document.body.append(button);
  onTestFinished(() => button.remove());
  using page = flatPage({ window: 2, node: { onScrollToIndex: () => undefined } });
  page.get("src").focus();
  await page.press("End");
  button.focus();
  await page.setNode({ node: { value: "readme.md", label: "readme.md" } });
  expect(document.activeElement).toBe(button);
});

test("a row that shows another node takes the focus and the tab stop that wait for it", async () => {
  using page = flatPage({
    data: files.slice(1),
    window: 1,
    node: { onScrollToIndex: () => undefined },
  });
  page.get("package.json").focus();
  await page.press("End");
  page.get("package.json").blur();
  await page.setNode({ node: { value: "readme.md", label: "readme.md" } });
  expect(page.focused()).toBe("readme.md");
});

test("a row whose node is selected by the app becomes the tab stop", async () => {
  using page = flatPage();
  await page.settled();
  expect(page.tabStops()).toEqual(["src"]);
  page.store.select("readme.md");
  await page.settled();
  expect(page.tabStops()).toEqual(["readme.md"]);
  expect(page.labelOf("readme.md").getAttribute("data-selected")).toBe("");
});

test("a row draws a line for each level above it that goes on, at the column of that level", async () => {
  const button = { value: "button", label: "Button.tsx" };
  const index = { value: "index", label: "index.ts" };
  const inside = { value: "components", label: "components", children: [button] };
  const linesOf = (row: HTMLElement) =>
    [...row.querySelectorAll<HTMLElement>("[data-line]")].map(
      (line) => `${line.dataset["line"]} ${line.style.getPropertyValue("--tree-level")}`,
    );
  const drawnIn = async (children: readonly (typeof index)[]) => {
    using page = flatPage({
      data: [{ value: "src", label: "src", children: [...children] }],
      store: { initialExpandedState: { src: true, components: true } },
    });
    await page.settled();
    return Object.fromEntries(
      ["src", "components", "button", "index"].map((value) => [value, linesOf(page.get(value))]),
    );
  };
  expect(await drawnIn([inside, index])).toEqual({
    src: [],
    components: ["continuing 2"],
    button: ["continuing 2", "closing 3"],
    index: ["closing 2"],
  });
  expect(await drawnIn([index, inside])).toEqual({
    src: [],
    components: ["closing 2"],
    button: ["closing 3"],
    index: ["continuing 2"],
  });
});

test("a row that goes with the tab stop leaves it to the first row", async () => {
  using page = flatPage({ store: { initialExpandedState: { src: true } } });
  page.get("src/components").focus();
  await page.settled();
  expect(page.tabStops()).toEqual(["src/components"]);
  page.store.collapse("src");
  await page.settled();
  expect(page.tabStops()).toEqual(["src"]);
});

test("rows that each stand in an element of their own are one tree with one tab stop", async () => {
  using page = flatPage({ withFlatData: false, row: (row) => <div role="none">{row}</div> });
  await page.settled();
  expect(page.tabStops()).toEqual(["src"]);
  page.get("src").focus();
  await page.press("End");
  expect(page.focused()).toBe("readme.md");
  expect(page.tabStops()).toEqual(["readme.md"]);
});

test("a line of a row takes the class that the app gives to lines", async () => {
  using page = flatPage({
    store: { initialExpandedState: { src: true } },
    node: { classes: { line: "own-line" } },
  });
  await page.settled();
  const line = page.get("src/components").querySelector("[data-line]");
  expect(line?.classList.contains("own-line")).toBe(true);
});

test("rows that the app shows one at a time keep one tab stop as they come and go", async () => {
  const [count, setCount] = createSignal(1);
  const nodes = files.slice(1);
  using page = shown(() => {
    const store = library.createTree();
    return (
      <div role="tree" data-tree-root="" aria-label="Files">
        <For each={nodes.slice(0, count()).toReversed()}>
          {(node) => (
            <library.FlatTreeNode
              node={node}
              parent={null}
              level={1}
              hasChildren={false}
              expanded={false}
              store={store}
            />
          )}
        </For>
      </div>
    );
  });
  const tabStops = async () => {
    flush();
    await new Promise((resolve) => setTimeout(resolve));
    return [...page.host.querySelectorAll("[role=treeitem][tabindex='0']")].map(
      (row) => row.textContent,
    );
  };
  expect(await tabStops()).toEqual(["package.json"]);
  setCount(2);
  expect(await tabStops()).toEqual(["readme.md"]);
  setCount(1);
  expect(await tabStops()).toEqual(["package.json"]);
});

test("the label of a row takes the class that the app gives to labels", async () => {
  using page = flatPage({ node: { classes: { label: "own-label" } } });
  await page.settled();
  expect(page.labelOf("src").classList.contains("own-label")).toBe(true);
});
