import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";
import { inSection } from "#/tests/support/in-section.ts";

const test = base.extend(showsOnly("../src/sections/TreeSection.tsx"));

const name = "Tree";

const swapped = {
  before: "Swap open and closed を押す前: src は開いています。",
  after: "押した後: src が閉じました。前の状態から次を決めています。",
};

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

const albumsIn = (page: Page) => {
  const card = inSection(page, "tree").getByTestId("tree-albums");
  const tree = card.getByRole("tree", { name: "Photo albums", exact: true });
  return {
    tree,
    upload: card.getByRole("button", { name: "Upload Cake.jpg to Birthdays", exact: true }),
    told: () => card.locator('[aria-live="assertive"]').textContent(),
    anaDeletes: async () => {
      await card
        .getByRole("button", { name: "Ana deletes her albums in 2 seconds", exact: true })
        .dispatchEvent("click");
      await expect.poll(() => valuesIn(tree)).not.toContain("Ana's dog");
    },
  };
};

const isInView = async (box: Locator, row: Locator) => {
  const [outer, inner] = [await box.boundingBox(), await row.boundingBox()];
  if (outer === null || inner === null) return false;
  return inner.y >= outer.y - 1 && inner.y + inner.height <= outer.y + outer.height + 1;
};

describe("Tree in a freshly hydrated page", () => {
  test("a press and the keys open folders, a folder loads what is in it, and every file can be shown at once", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const card = inSection(playwrightPage(hydrated), "tree").getByTestId("tree-project");
    const tree = card.getByRole("tree", { name: "Project", exact: true });
    const src = nodeIn(tree, "src");

    await caption(browser, name, "操作の前: src は開き、components は閉じています。");
    expect(await src.getAttribute("aria-expanded")).toBe("true");
    await rowIn(tree, "src/components").click();
    await nodeIn(tree, "src/components/Card.tsx").waitFor();
    await caption(browser, name, "components を押した後: 開きました。");

    await src.focus();
    await src.press("ArrowDown");
    await expect.poll(() => holdsFocus(nodeIn(tree, "src/components"))).toBe(true);
    await nodeIn(tree, "src/components").press("ArrowLeft");
    await expect
      .poll(() => nodeIn(tree, "src/components").getAttribute("aria-expanded"))
      .toBe("false");
    await caption(browser, name, "下の矢印で components へ移り、左の矢印で閉じました。");

    await rowIn(tree, "node_modules").click();
    await rowIn(tree, "node_modules").getByText("loading", { exact: true }).waitFor();
    await nodeIn(tree, "node_modules/solid-js").waitFor();
    await caption(browser, name, "node_modules を開くと、中身を読み込みました。");

    const swap = card.getByRole("button", { name: "Swap open and closed", exact: true });
    await caption(browser, name, swapped.before);
    await swap.click();
    await expect.poll(() => src.getAttribute("aria-expanded")).toBe("false");
    await caption(browser, name, swapped.after);
    await swap.click();
    await expect.poll(() => src.getAttribute("aria-expanded")).toBe("true");

    await card.getByRole("button", { name: "Collapse all", exact: true }).click();
    await expect.poll(() => valuesIn(tree)).toHaveLength(4);
    await card.getByRole("button", { name: "Go to Card.tsx", exact: true }).click();
    await nodeIn(tree, "src/components/Card.tsx").waitFor();
    await caption(browser, name, "Go to Card.tsx を押すと、上のフォルダーも開きました。");
  });

  test("a file moves with the pointer and with the keys", async ({ browser, hydrated }) => {
    await focusOn(browser, "tree", name);
    const card = inSection(playwrightPage(hydrated), "tree").getByTestId("tree-project");
    const tree = card.getByRole("tree", { name: "Project", exact: true });

    await rowIn(tree, "readme.md").dragTo(rowIn(tree, "src"), { targetPosition: { x: 40, y: 2 } });
    await expect.poll(async () => (await valuesIn(tree))[0]).toBe("readme.md");
    await caption(browser, name, "ドラッグの後: readme.md が src の上に移りました。");

    const readme = nodeIn(tree, "readme.md");
    await readme.focus();
    await readme.press("Control+ArrowDown");
    await readme.press("Escape");
    expect((await valuesIn(tree))[0]).toBe("readme.md");
    await readme.press("Control+ArrowDown");
    const still = { image: "keyboard-move", parts: [rowIn(tree, "readme.md")] };
    await caption(
      browser,
      name,
      "Control と矢印で readme.md をつかみ、置く場所に線が出ました。",
      still,
    );
    await readme.press("Enter");
    await expect.poll(async () => (await valuesIn(tree))[0]).toBe("src");
    await expect.poll(() => holdsFocus(readme)).toBe(true);
    await caption(browser, name, "Enter で置きました。フォーカスは readme.md に残ります。", still);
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

    await caption(browser, name, "操作の前: つなぎ線だけがオンです。");
    expect(await tree.getAttribute("data-with-lines")).not.toBeNull();
    const near = await start("src/index.ts");
    expect(await valuesIn(tree)).not.toContain("src/components/Card.tsx");

    await toggle("Lines");
    await expect.poll(() => tree.getAttribute("data-with-lines")).toBeNull();
    await caption(browser, name, "Lines をオフにした後: 線が消えました。");

    await toggle("Select on press");
    await rowIn(tree, "src/index.ts").click();
    await rowIn(tree, "readme.md").click({ modifiers: ["Shift"] });
    await expect
      .poll(() => told("Selected files"))
      .toBe("src/index.ts, node_modules, package.json, readme.md");
    await caption(browser, name, "Select on press をオンにした後: Shift で間の行も選びました。");

    await toggle("Checkboxes");
    await nodeIn(tree, "src").focus();
    await nodeIn(tree, "src").press("Space");
    await expect
      .poll(() => told("Checked files"))
      .toBe("src/components/Button.tsx, src/components/Card.tsx, src/index.ts");
    await caption(
      browser,
      name,
      "Checkboxes をオンにした後: src でスペースを押し、中をすべてチェックしました。",
    );

    await toggle("Drag by a handle");
    await expect.poll(() => rowIn(tree, "src").getAttribute("draggable")).toBe("false");
    expect(await tree.locator("[data-handle]").count()).toBeGreaterThan(0);

    await toggle("Keep closed nodes");
    await expect.poll(() => valuesIn(tree)).toContain("src/components/Card.tsx");
    expect(await nodeIn(tree, "src/components/Card.tsx").isVisible()).toBe(false);

    await toggle("Wide levels");
    await expect.poll(() => start("src/index.ts")).toBeGreaterThan(near);
    await caption(browser, name, "持ち手、閉じた行を残す、広い字下げをオンにした後です。");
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
    await caption(browser, name, "card で検索した後: 合うファイルと上のフォルダーが残りました。");
  });

  test("a photo uploaded into a closed album is scrolled to as soon as it comes", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const { tree, upload } = albumsIn(playwrightPage(hydrated));
    const cake = rowIn(tree, "Birthdays/Cake.jpg");
    const still = { image: "scroll-to-an-upload", parts: [tree, upload, cake] };

    await tree.evaluate((element) => element.scrollIntoView({ block: "center" }));
    expect(await nodeIn(tree, "Birthdays").getAttribute("aria-expanded")).toBe("false");
    await caption(
      browser,
      name,
      "ボタンを押す前：一覧（1）は先頭にあり、Birthdays は閉じている。",
      still,
    );
    await upload.click();
    await cake.waitFor();
    await expect.poll(() => isInView(tree, cake)).toBe(true);
    await caption(
      browser,
      name,
      "ボタン（2）を押した後：届いた Cake.jpg（3）まで一覧がスクロールした。",
      still,
    );
    expect(await nodeIn(tree, "Birthdays").getAttribute("aria-expanded")).toBe("true");
  });

  test("an album that the keys move goes to a place that is left after another person deletes albums", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const { tree, anaDeletes, told } = albumsIn(playwrightPage(hydrated));
    const spring = nodeIn(tree, "Spring");

    await tree.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await spring.focus();
    await spring.press("Control+ArrowDown");
    await spring.press("End");
    expect(await told()).toBe("Spring after Ana's dog");
    await caption(
      browser,
      name,
      "削除の前：Spring をキーで運び、最後の Ana's dog（1）の下に線が出ている。",
      { image: "move-while-albums-go", parts: [rowIn(tree, "Ana's dog")] },
    );
    await anaDeletes();
    await spring.press("ArrowUp");
    await expect.poll(told).toBe("Spring after Birthdays");
    await caption(
      browser,
      name,
      "Ana のアルバム 2 つが消え、上の矢印を押した後：残った Birthdays（1）の下に線が移った。",
      { image: "move-while-albums-go", parts: [rowIn(tree, "Birthdays")] },
    );
    await spring.press("Enter");
    await expect
      .poll(() => valuesIn(tree))
      .toEqual(["Summer", "Autumn", "Winter", "Birthdays", "Spring"]);
    await caption(browser, name, "Enter を押した後：Spring（1）が最後に置かれた。", {
      image: "move-while-albums-go",
      parts: [rowIn(tree, "Spring")],
    });
  });

  test("Enter cancels the move of an album whose place another person deleted, and the keys work again", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(browser, "tree", name);
    const { tree, anaDeletes, told } = albumsIn(playwrightPage(hydrated));
    const spring = nodeIn(tree, "Spring");
    const springRow = rowIn(tree, "Spring");

    await tree.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await spring.focus();
    await spring.press("Control+ArrowDown");
    await spring.press("End");
    await anaDeletes();
    await caption(
      browser,
      name,
      "Enter を押す前：置く場所は消えたが、Spring（1）はまだ運んでいる途中で薄い。",
      { image: "cancel-a-place-that-went", parts: [springRow] },
    );
    await spring.press("Enter");
    await expect.poll(told).toBe("Move cancelled, Spring returned to its original position");
    expect(await valuesIn(tree)).toEqual(["Spring", "Summer", "Autumn", "Winter", "Birthdays"]);
    await caption(
      browser,
      name,
      "Enter を押した後：移動をやめ、Spring（1）は元の濃さで元の場所にある。",
      { image: "cancel-a-place-that-went", parts: [springRow] },
    );
    await spring.press("ArrowDown");
    await expect.poll(() => holdsFocus(nodeIn(tree, "Summer"))).toBe(true);
    await caption(browser, name, "下の矢印を押した後：キーは元どおり動き、Summer（1）へ移った。", {
      image: "cancel-a-place-that-went",
      parts: [rowIn(tree, "Summer")],
    });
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
    await caption(browser, name, "End を押した後: 10,100 行の最後に届きました。");
  });
});
