import { flush } from "solid-js";
import { afterEach, beforeEach, expect, onTestFinished, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { framesDrawn } from "#/tests/moments.ts";
import { files, treePage } from "#/tests/tree-pages.tsx";
import {
  openSolidDiagnosticsGate,
  type SolidDiagnosticsGate,
} from "../../../tests/support/solid-diagnostics.ts";

const { createAgent } = await import("#/dist/headless.js");

let gate: SolidDiagnosticsGate;

beforeEach(() => {
  gate = openSolidDiagnosticsGate({ exclusive: true });
});

afterEach(() => {
  expect(gate.finishDescribed()).toEqual([]);
});

function errorsThrown() {
  const thrown: unknown[] = [];
  const hears = (event: ErrorEvent) => {
    event.preventDefault();
    thrown.push(event.error);
  };
  window.addEventListener("error", hears);
  onTestFinished(() => window.removeEventListener("error", hears));
  return thrown;
}

async function agentDoes(action: string, ...args: unknown[]) {
  const agent = await createAgent();
  const entry = agent.snapshot().find(({ component }) => component === "tree");
  if (entry === undefined) throw new Error("The agent's snapshot has no tree.");
  const { ok } = await agent.act({ steps: [{ ref: entry.ref, action, args }] });
  flush();
  return ok;
}

test("an agent opens and closes nodes, and each node that changes is told once", async () => {
  const told: string[] = [];
  using page = treePage({
    store: {
      initialExpandedState: { src: true },
      onNodeExpand: (value) => told.push(`open ${value}`),
      onNodeCollapse: (value) => told.push(`close ${value}`),
    },
  });
  await agentDoes("setExpanded", ["src", "src/components"]);
  expect(page.values()).toContain("src/components/Button.tsx");
  await agentDoes("setExpanded", ["src"]);
  expect(page.values()).not.toContain("src/components/Button.tsx");
  expect(page.values()).toContain("src/index.ts");
  expect(told).toEqual(["open src/components", "close src/components"]);
});

test("an agent selects one node, or several with multiple, and clears them", async () => {
  using one = treePage();
  await agentDoes("setValue", "src");
  expect(one.store.getSelectedState()).toEqual(["src"]);
  await agentDoes("setValue", null);
  expect(one.store.getSelectedState()).toEqual([]);
  one[Symbol.dispose]();
  using several = treePage({ store: { multiple: true } });
  await agentDoes("setValue", ["src", "readme.md"]);
  expect(several.store.getSelectedState()).toEqual(["src", "readme.md"]);
});

test("a tree that shows several selected nodes without multiple takes the last one an agent asks for", async () => {
  using page = treePage({ store: { initialSelectedState: ["src", "package.json"] } });
  await agentDoes("setValue", ["src", "readme.md"]);
  expect(page.store.getSelectedState()).toEqual(["readme.md"]);
});

test("the focus stays on its node when the nodes change places", async () => {
  using page = treePage();
  page.get("readme.md").focus();
  await page.setProps({ data: [...files].toReversed() });
  expect(page.values()).toEqual(["readme.md", "package.json", "src"]);
  expect(page.focused()).toBe("readme.md");
  await page.setProps({ data: files });
  expect(page.focused()).toBe("readme.md");
});

test("nodes that change places take no focus from what is outside the tree, and none when nothing has it", async () => {
  using page = treePage();
  const outside = page.host.appendChild(document.createElement("button"));
  page.get("src").focus();
  await page.settled();
  outside.focus();
  await page.setProps({ data: [...files].toReversed() });
  expect(document.activeElement).toBe(outside);
  outside.blur();
  await page.setProps({ data: files });
  expect(document.activeElement).toBe(document.body);
});

test("letters typed on a node go to the node that starts with them, and none typed with Control or in a field do", async () => {
  using page = treePage({
    tree: {
      renderNode: (row) => (
        <div {...row.elementProps}>
          {row.node.label}
          <input aria-label={`Rename ${row.node.value}`} />
        </div>
      ),
    },
  });
  page.get("src").focus();
  await page.press("r", { ctrlKey: true });
  expect(page.focused()).toBe("src");
  await page.press("r");
  expect(page.focused()).toBe("readme.md");
  const field = page.labelOf("readme.md").querySelector("input") as HTMLInputElement;
  field.focus();
  await page.press("s");
  expect(document.activeElement).toBe(field);
});

test("Space and Enter do nothing when the props leave them nothing to do", async () => {
  using page = treePage({
    tree: { expandOnSpace: false, expandOnClick: false, selectOnClick: false },
  });
  page.get("src").focus();
  for (const key of [" ", "Enter"]) await page.press(key);
  expect(page.store.getSelectedState()).toEqual([]);
  expect(page.get("src").getAttribute("aria-expanded")).toBe("false");
});

test("an arrow key pressed before the page shows the nodes just opened moves no focus and throws nothing", async () => {
  using page = treePage();
  page.get("src").focus();
  const thrown = errorsThrown();
  page.store.expand("src");
  page
    .get("src")
    .dispatchEvent(
      new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true, cancelable: true }),
    );
  await page.settled();
  expect(thrown).toEqual([]);
  expect(page.focused()).toBe("src");
});

test("a node picked up by the keyboard is marked with its row, and the focus within it keeps it, and out of it lets it go", async () => {
  using page = treePage({
    tree: {
      onDragDrop: () => {},
      renderNode: (row) => (
        <div {...row.elementProps}>
          {row.node.label}
          <button type="button">More</button>
        </div>
      ),
    },
  });
  const marks = () =>
    [page.get("readme.md"), page.labelOf("readme.md"), page.get("src"), page.labelOf("src")].map(
      (element) => element.getAttribute("data-dragging"),
    );
  expect(page.labelOf("readme.md").getAttribute("role")).toBe("none");
  page.get("readme.md").focus();
  await page.press("ArrowUp", { ctrlKey: true });
  expect(marks()).toEqual(["", "", null, null]);
  page.labelOf("readme.md").querySelector("button")?.focus();
  await page.settled();
  expect(marks()).toEqual(["", "", null, null]);
  page.get("src").focus();
  await page.settled();
  expect(marks()).toEqual([null, null, null, null]);
});

test("a node that the pointer drags is marked with its row once the browser has drawn what it carries", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  const row = page.labelOf("readme.md");
  row.dispatchEvent(
    new DragEvent("dragstart", { bubbles: true, dataTransfer: new DataTransfer() }),
  );
  await page.settled();
  expect(page.get("readme.md").getAttribute("data-dragging")).toBe("");
  await framesDrawn();
  await page.settled();
  expect(row.getAttribute("data-dragging")).toBe("");
  expect(page.labelOf("src").hasAttribute("data-dragging")).toBe(false);
});

test("a drop before or after a closed node leaves it closed, and one inside opens it", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  page.get("package.json").focus();
  await page.press("ArrowUp", { ctrlKey: true });
  expect(page.labelOf("src").getAttribute("data-drag-over")).toBe("before");
  await page.press("Enter");
  expect(page.get("src").getAttribute("aria-expanded")).toBe("false");
  await page.press("ArrowRight", { ctrlKey: true });
  await page.press("Enter");
  expect(page.get("src").getAttribute("aria-expanded")).toBe("true");
});

test("a handle is drawn only for a tree whose nodes move by it, off the tab order and hidden from assistive technology", async () => {
  using page = treePage({
    tree: {
      withDragHandle: true,
      renderNode: (row) => (
        <div {...row.elementProps}>
          <span
            data-handle={row.dragHandleProps === undefined ? "none" : "given"}
            {...row.dragHandleProps}
          />
          {row.node.label}
        </div>
      ),
    },
  });
  const handle = () => page.labelOf("src").querySelector<HTMLElement>("[data-handle]");
  expect(handle()?.dataset.handle).toBe("none");
  await page.setProps({ onDragDrop: () => {} });
  expect(handle()?.dataset.handle).toBe("given");
  expect([handle()?.getAttribute("tabindex"), handle()?.ariaHidden]).toEqual(["-1", "true"]);
  await page.setProps({ withDragHandle: false });
  expect(handle()?.dataset.handle).toBe("none");
});

test("the row of a loader stands one level below its node, as a node of the tree does", async () => {
  using page = treePage({
    store: { onLoadChildren: () => new Promise(() => {}) },
    tree: { data: [{ value: "remote", label: "remote", hasChildren: true }] },
  });
  await page.click("remote");
  const group = page.get("remote").querySelector<HTMLElement>('[role="group"]');
  const item = group?.querySelector<HTMLElement>('[role="none"]');
  expect(group?.classList).toContain("osechi-Tree-subtree");
  expect(item?.classList).toContain("osechi-Tree-node");
  expect(item?.firstElementChild?.classList).toContain("osechi-Tree-label");
  expect(item?.style.getPropertyValue("--tree-level")).toBe("2");
});

test("a node that the app moves is still found by the keys", async () => {
  using page = treePage({ store: { initialExpandedState: { src: true } } });
  const [src, pack, readme] = files;
  await page.setProps({ data: [{ ...src, children: [...(src.children ?? []), pack] }, readme] });
  page.get("src/index.ts").focus();
  await page.press("ArrowDown");
  expect(page.focused()).toBe("package.json");
  await page.press("ArrowDown");
  expect(page.focused()).toBe("readme.md");
});

test("a node picked up before the app takes onDragDrop away drops nothing and throws nothing", async () => {
  using page = treePage({ tree: { onDragDrop: () => {} } });
  const row = page.labelOf("src");
  const transfer = () => ({
    bubbles: true,
    cancelable: true,
    clientY: row.getBoundingClientRect().top + 1,
    dataTransfer: new DataTransfer(),
  });
  const thrown = errorsThrown();
  page.labelOf("readme.md").dispatchEvent(new DragEvent("dragstart", transfer()));
  row.dispatchEvent(new DragEvent("dragover", transfer()));
  await page.settled();
  await page.setProps({ onDragDrop: undefined });
  row.dispatchEvent(new DragEvent("drop", transfer()));
  await page.settled();
  expect(thrown).toEqual([]);
});

test("a tree that left the page is no longer the one its store scrolls", async () => {
  const page = treePage();
  const row = page.labelOf("readme.md");
  let scrolled = 0;
  row.scrollIntoView = () => void (scrolled += 1);
  page[Symbol.dispose]();
  document.body.append(page.host);
  page.store.scrollTo("readme.md");
  page.store.applyPendingScroll();
  page.host.remove();
  expect(scrolled).toBe(0);
});

test("a press on a row gives its node the focus", async () => {
  using page = treePage();
  await userEvent.click(page.labelOf("package.json"));
  expect(page.focused()).toBe("package.json");
});

test("a letter typed on a button in a row moves no focus", async () => {
  using page = treePage({
    tree: {
      renderNode: (row) => (
        <div {...row.elementProps}>
          {row.node.label}
          <button type="button">More</button>
        </div>
      ),
    },
  });
  const more = page.labelOf("src").querySelector("button");
  more?.focus();
  await page.press("r");
  expect(document.activeElement).toBe(more);
});

test("a press beside the row of a node, on the lines of its children, selects and closes nothing", async () => {
  using page = treePage({
    store: { initialExpandedState: { src: true } },
    tree: { selectOnClick: true },
  });
  for (const element of [page.get("src"), page.get("src").querySelector('[role="group"]')]) {
    element?.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await page.settled();
  }
  expect(page.store.getSelectedState()).toEqual([]);
  expect(page.get("src").getAttribute("aria-expanded")).toBe("true");
});

test("a move by the keyboard names the nodes by what their rows show", async () => {
  using page = treePage({
    tree: {
      data: [
        { value: "1", label: "Invoices" },
        { value: "2", label: "Receipts" },
      ],
      onDragDrop: () => {},
    },
  });
  page.get("2").focus();
  await page.press("ArrowUp", { ctrlKey: true });
  const told = page.host.querySelector('[aria-live="assertive"]')?.textContent;
  expect(told).toContain("Receipts before Invoices");
});
