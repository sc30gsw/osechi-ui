import { describe } from "@e2e-dev/web";
import { expect } from "e2e";
import {
  swipeActionsMessages,
  type SwipeActionsMessage as Name,
  swipeActionsSectionId,
  swipeActionsPortals,
  type SwipeActionsToggle,
} from "#/src/sections/swipe-actions-setups.ts";
import { caption, focusOn } from "#/tests/support/captions.ts";
import { playwrightPage } from "#/tests/support/e2e-page.ts";
import { test as base } from "#/tests/support/e2e-playground.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { showsOnly } from "#/tests/support/shows-only.ts";

const test = base.extend(showsOnly("../src/sections/SwipeActionsSection.tsx"));

const component = "SwipeActions";

describe("SwipeActions in a freshly hydrated page", () => {
  test("a pull shows the actions of a row, a full pull runs the main one, and the keys and a menu reach them too", async ({
    browser,
    hydrated,
  }) => {
    await focusOn(
      browser,
      swipeActionsSectionId,
      component,
      Object.values(swipeActionsPortals).map((id) => `#${id}`),
    );
    const page = playwrightPage(hydrated);
    const section = inSection(page, swipeActionsSectionId);
    const row = (name: Name) =>
      section.getByRole("listitem").filter({ hasText: `A message from ${name}` });
    const link = (name: Name) =>
      section.getByRole("link", { name: `A message from ${name}`, exact: true });
    const button = (name: string) => section.getByRole("button", { name, exact: true });
    const names = () => section.getByRole("link").allTextContents();
    const only = (...left: readonly Name[]) => left.map((name) => `A message from ${name}`);
    const still = (image: string, ...parts: readonly ReturnType<typeof row>[]) => ({
      image,
      parts,
    });
    const press = async (name: Name, at = 0.8) => {
      const box = await row(name).boundingBox();
      if (box === null) throw new Error(`the row of ${name} is not shown.`);
      const from = { x: box.x + box.width * at, y: box.y + box.height / 2 };
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      return {
        to: async (x: number) => {
          await page.mouse.move(from.x + x, from.y, { steps: 8 });
          await page.waitForTimeout(200);
        },
        letGo: () => page.mouse.up(),
      };
    };
    const pull = async (name: Name, x: number, at?: number) => {
      const finger = await press(name, at);
      await finger.to(x);
      await finger.letGo();
    };
    const toggle = (name: SwipeActionsToggle) => button(name).click();

    const opened = section.getByRole("listitem").filter({ hasText: "A row that is open at first" });
    await button("Pin").waitFor();
    await caption(
      browser,
      component,
      "最初から開いている行：サーバーで描いたページでも、操作が見えています。",
      still("open-at-first", opened, button("Pin")),
    );
    await button("Pin").click();
    await section.getByText("Pinned Eve", { exact: true }).waitFor();
    await expect.poll(() => button("Pin").count()).toBe(0);
    await caption(
      browser,
      component,
      "「Pin」を押した後：行が閉じ、操作が隠れました。",
      still("open-at-first", opened),
    );

    await caption(
      browser,
      component,
      "左へ引く前：行の操作は見えません。",
      still("pull-open", row("Ann")),
    );
    expect(await button("Delete").count()).toBe(0);
    const onItsLink = 0.2;
    await pull("Ann", -120, onItsLink);
    await button("Delete").waitFor();
    await caption(
      browser,
      component,
      "左へ引いた後：右側に「Mute」と「Delete」が出ました。",
      still("pull-open", row("Ann"), button("Delete")),
    );

    await caption(
      browser,
      component,
      "開いた行の「⋯」を押す前：操作が見えています。",
      still("press-closes", row("Ann"), button("More for Ann")),
    );
    await button("More for Ann").click();
    await expect.poll(() => button("Delete").count()).toBe(0);
    await caption(
      browser,
      component,
      "「⋯」を押した後：行が閉じただけで、メニューは開きません。",
      still("press-closes", row("Ann"), button("More for Ann")),
    );
    expect(await inSection(page, swipeActionsPortals.Ann).getByRole("menuitem").count()).toBe(0);
    await link("Ann").click();
    await section.getByText("Opened Ann", { exact: true }).waitFor();

    const main = row("Ann").locator("button", { hasText: "Delete" });
    const covered = () =>
      main.evaluate((each) => Number.parseFloat(getComputedStyle(each, "::after").width) > 300);
    const finger = await press("Ann");
    await finger.to(-120);
    await caption(
      browser,
      component,
      "引いている途中、前：操作が二つ並んでいます。",
      still("full-pull-undone", row("Ann")),
    );
    await finger.to(-320);
    await expect.poll(covered).toBe(true);
    await caption(
      browser,
      component,
      "行の六割を越えて引いた後：「Delete」が「Mute」を覆いました。",
      still("full-pull-undone", row("Ann")),
    );
    await finger.to(-120);
    await expect.poll(covered).toBe(false);
    await finger.letGo();
    await button("Mute").click();
    await section.getByText("Muted Ann", { exact: true }).waitFor();
    await expect.poll(() => button("Mute").count()).toBe(0);

    await caption(
      browser,
      component,
      "最後まで左へ引く前：メッセージは四つです。",
      still("full-pull", row("Ben"), row("Cem")),
    );
    await pull("Ben", -320);
    await section.getByText("Deleted Ben", { exact: true }).waitFor();
    await expect.poll(names).toEqual(only("Ann", "Cem", "Dee"));
    await caption(
      browser,
      component,
      "最後まで左へ引いた後：行が出ていき、下の行が詰まりました。",
      still("full-pull", row("Cem"), section.getByText("Deleted Ben", { exact: true })),
    );

    await caption(
      browser,
      component,
      "右へ引く前：行の左側の操作は見えません。",
      still("start-side", row("Cem")),
    );
    await pull("Cem", 90);
    await button("Save").waitFor();
    await caption(
      browser,
      component,
      "右へ引いた後：左側に「Save」が出ました。",
      still("start-side", row("Cem"), button("Save")),
    );
    await page.keyboard.press("Escape");

    await row("Ann").focus();
    await caption(
      browser,
      component,
      "左の矢印キーを押す前：行にフォーカスがあります。",
      still("keyboard", row("Ann")),
    );
    await page.keyboard.press("ArrowLeft");
    await expect
      .poll(() => button("Mute").evaluate((each) => each === document.activeElement))
      .toBe(true);
    await caption(
      browser,
      component,
      "左の矢印キーを押した後：操作が出て、「Mute」にフォーカスが移りました。",
      still("keyboard", row("Ann"), button("Mute")),
    );
    await page.keyboard.press("ArrowRight");
    await caption(
      browser,
      component,
      "「Delete」を押す前：三つの行が並んでいます。",
      still("press-removes", row("Ann"), row("Cem")),
    );
    await page.keyboard.press("Enter");
    await expect.poll(() => row("Ann").getAttribute("data-leaving")).toBe("");
    await expect.poll(names).toEqual(only("Cem", "Dee"));
    await expect
      .poll(() => row("Cem").evaluate((each) => each === document.activeElement))
      .toBe(true);
    await caption(
      browser,
      component,
      "「Delete」を押した後：行が横へ出ていき、下の行が詰まりました。",
      still("press-removes", row("Cem"), section.getByText("Deleted Ann", { exact: true })),
    );

    await caption(
      browser,
      component,
      "メニューから消す前：引かなくても使えるボタンがあります。",
      still("menu", row("Cem"), button("More for Cem")),
    );
    await button("More for Cem").click();
    await inSection(page, swipeActionsPortals.Cem)
      .getByRole("menuitem", { name: "Delete", exact: true })
      .click();
    await expect.poll(names).toEqual(only("Dee"));
    await caption(
      browser,
      component,
      "メニューから消した後：引いたときと同じ結果です。",
      still("menu", row("Dee"), section.getByText("Deleted Cem", { exact: true })),
    );

    await button("Bring them back").click();
    await expect.poll(names).toEqual(only(...swipeActionsMessages));
    await toggle("Lock the first");
    await caption(
      browser,
      component,
      "使えない行を引く前：一番上の行を止めてあります。",
      still("disabled", row("Ann"), button("Lock the first")),
    );
    await pull("Ann", -320);
    await caption(
      browser,
      component,
      "使えない行を引いた後：動かず、操作も出ません。",
      still("disabled", row("Ann")),
    );
    expect(await button("Delete").count()).toBe(0);
    expect(await names()).toEqual(only(...swipeActionsMessages));

    await toggle("Keep every message");
    await caption(
      browser,
      component,
      "アプリが残す行を最後まで引く前：四つあります。",
      still("stays", row("Ben")),
    );
    await pull("Ben", -320);
    await section.getByText("Deleted Ben", { exact: true }).waitFor();
    await expect.poll(() => row("Ben").getAttribute("data-leaving")).toBe(null);
    await caption(
      browser,
      component,
      "アプリが残す行を最後まで引いた後：行が元の場所に戻りました。",
      still("stays", row("Ben")),
    );
    expect(await names()).toEqual(only(...swipeActionsMessages));
  });
});
