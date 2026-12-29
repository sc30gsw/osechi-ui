import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/TreeSection.tsx"));

const name = "Tree";

const nodeIn = (tree: Locator, value: string) =>
  tree.locator(`[role="treeitem"][data-value="${value}"]`);

const rowIn = (tree: Locator, value: string) =>
  nodeIn(tree, value).locator(`[data-value="${value}"]`).first();

const holdsFocus = (node: Locator) =>
  node.evaluate((element) => element === document.activeElement);

const valuesIn = (tree: Locator) =>
  tree
    .getByRole("treeitem", { includeHidden: true })
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-value")));

describe("Tree in a freshly hydrated page", () => {
  test("a press and the keys open folders, a folder loads what is in it, and every file can be shown at once", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const card = inSection(playwrightPage(hydrated), "tree").getByTestId("tree-project");
    const tree = card.getByRole("tree", { name: "Project", exact: true });
    const src = nodeIn(tree, "src");

    await caption(browser, name, "Before: src is open, components is closed.");
    expect(await src.getAttribute("aria-expanded")).toBe("true");
    await rowIn(tree, "src/components").click();
    await nodeIn(tree, "src/components/Card.tsx").waitFor();
    await caption(browser, name, "After a press: components is open.");

    await src.focus();
    await src.press("ArrowDown");
    await expect.poll(() => holdsFocus(nodeIn(tree, "src/components"))).toBe(true);
    await nodeIn(tree, "src/components").press("ArrowLeft");
    await expect
      .poll(() => nodeIn(tree, "src/components").getAttribute("aria-expanded"))
      .toBe("false");
    await caption(browser, name, "Arrow down moves to components, arrow left closes it.");

    await rowIn(tree, "node_modules").click();
    await rowIn(tree, "node_modules").getByText("loading", { exact: true }).waitFor();
    await nodeIn(tree, "node_modules/solid-js").waitFor();
    await caption(browser, name, "node_modules loaded what is in it when it opened.");

    const swap = card.getByRole("button", { name: "Swap open and closed", exact: true });
    await caption(browser, name, "Swap open and closed: before.");
    await swap.click();
    await expect.poll(() => src.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, name, "Swap open and closed: after. src was open and is closed.");
    await swap.click();
    await expect.poll(() => src.getAttribute("aria-expanded")).toBe("true");

    await card.getByRole("button", { name: "Collapse all", exact: true }).click();
    await expect.poll(() => valuesIn(tree)).toHaveLength(4);
    await card.getByRole("button", { name: "Go to Card.tsx", exact: true }).click();
    await nodeIn(tree, "src/components/Card.tsx").waitFor();
    await caption(browser, name, "Go to Card.tsx opened the folders above it.");
  });

  test("a file moves with the pointer and with the keys", async ({ browser, hydrated }) => {
    await focusOn(browser, "tree", name);
    const card = inSection(playwrightPage(hydrated), "tree").getByTestId("tree-project");
    const tree = card.getByRole("tree", { name: "Project", exact: true });

    await rowIn(tree, "readme.md").dragTo(rowIn(tree, "src"), { targetPosition: { x: 40, y: 2 } });
    await expect.poll(async () => (await valuesIn(tree))[0]).toBe("readme.md");
    await caption(browser, name, "After a drag: readme.md is above src.");

    const readme = nodeIn(tree, "readme.md");
    await readme.focus();
    await readme.press("Control+ArrowDown");
    await readme.press("Escape");
    expect((await valuesIn(tree))[0]).toBe("readme.md");
    await readme.press("Control+ArrowDown");
    await caption(browser, name, "Control and an arrow key pick readme.md up and mark a place.");
    await readme.press("Enter");
    await expect.poll(async () => (await valuesIn(tree))[0]).toBe("src");
    await expect.poll(() => holdsFocus(readme)).toBe(true);
    await caption(browser, name, "Enter drops it there, and it keeps the focus.");
  });

  test("each setting changes the lines, the selection, the checkboxes, the handle, the closed nodes and the room", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const card = inSection(playwrightPage(hydrated), "tree").getByTestId("tree-project");
    const tree = card.getByRole("tree", { name: "Project", exact: true });
    const toggle = (setting: string) =>
      card.getByRole("button", { name: setting, exact: true }).click();
    const told = (label: string) => card.getByLabel(label, { exact: true }).textContent();
    const start = (value: string) =>
      rowIn(tree, value).evaluate((row) =>
        Number.parseFloat(getComputedStyle(row).paddingInlineStart),
      );

    await caption(browser, name, "Before: only the lines are on.");
    expect(await tree.getAttribute("data-with-lines")).not.toBeNull();
    const near = await start("src/index.ts");
    expect(await valuesIn(tree)).not.toContain("src/components/Card.tsx");

    await toggle("Lines");
    await expect.poll(() => tree.getAttribute("data-with-lines")).toBeNull();
    await caption(browser, name, "Lines: after (off).");

    await toggle("Select on press");
    await rowIn(tree, "src/index.ts").click();
    await rowIn(tree, "readme.md").click({ modifiers: ["Shift"] });
    await expect
      .poll(() => told("Selected files"))
      .toBe("src/index.ts, node_modules, package.json, readme.md");
    await caption(browser, name, "Select on press: after (on). Shift selected a range.");

    await toggle("Checkboxes");
    await nodeIn(tree, "src").focus();
    await nodeIn(tree, "src").press("Space");
    await expect
      .poll(() => told("Checked files"))
      .toBe("src/components/Button.tsx, src/components/Card.tsx, src/index.ts");
    await caption(browser, name, "Checkboxes: after (on). Space on src checked all in it.");

    await toggle("Drag by a handle");
    await expect.poll(() => rowIn(tree, "src").getAttribute("draggable")).toBe("false");
    expect(await tree.locator("[data-handle]").count()).toBeGreaterThan(0);

    await toggle("Keep closed nodes");
    await expect.poll(() => valuesIn(tree)).toContain("src/components/Card.tsx");
    expect(await nodeIn(tree, "src/components/Card.tsx").isVisible()).toBe(false);

    await toggle("Wide levels");
    await expect.poll(() => start("src/index.ts")).toBeGreaterThan(near);
    await caption(browser, name, "A handle, closed nodes kept, wide levels: after (on).");
  });

  test("a search keeps the files that match and the folders above them", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const card = inSection(playwrightPage(hydrated), "tree").getByTestId("tree-filter");
    const tree = card.getByRole("tree", { name: "Found files", exact: true });
    await card.getByRole("textbox", { name: "Find a file", exact: true }).fill("card");
    await expect
      .poll(() => valuesIn(tree))
      .toEqual(["src", "src/components", "src/components/Card.tsx"]);
    await caption(browser, name, "A search for card shows the file and the folders above it.");
  });

  test("a list of 10,100 rows renders the ones in view, and End reaches the last", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const card = inSection(playwrightPage(hydrated), "tree").getByTestId("tree-long");
    const tree = card.getByRole("tree", { name: "Logs", exact: true });
    await card.getByRole("button", { name: "Expand every day", exact: true }).click();
    await expect
      .poll(() => card.getByLabel("Rows in the list", { exact: true }).textContent())
      .toBe("10100");
    expect((await valuesIn(tree)).length).toBeLessThan(20);
    await nodeIn(tree, "day-0").focus();
    await nodeIn(tree, "day-0").press("End");
    await expect.poll(() => holdsFocus(nodeIn(tree, "day-99/line-99"))).toBe(true);
    await caption(browser, name, "End reached the last of 10,100 rows.");
  });
});
