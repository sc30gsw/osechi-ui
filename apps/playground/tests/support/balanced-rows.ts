import { expect } from "e2e";
import type { Locator, Page } from "playwright";
import { caption } from "#/tests/support/captions.ts";
import { inSection } from "#/tests/support/in-section.ts";
import { sizesOfRows } from "#/tests/support/rows.ts";

const lefts = (buttons: Locator) =>
  buttons.evaluateAll((each) => each.map((button) => button.getBoundingClientRect().left));

export async function expectTheButtonToBalanceTheRows(
  browser: Parameters<typeof caption>[0],
  page: Page,
  { component, sectionId }: { component: "Flex" | "Group"; sectionId: string },
): Promise<void> {
  const section = inSection(page, sectionId);
  const topics = section.getByRole("group", { name: "Topics", exact: true });
  const balance = section.getByRole("button", { name: "Balance the rows", exact: true });
  const shown = { image: `balanced-rows-${component.toLowerCase()}`, parts: [topics, balance] };
  const canBalance = await page.evaluate(() => CSS.supports("flex-wrap", "balance"));
  await balance.scrollIntoViewIfNeeded();

  const inEachRow = async () => sizesOfRows(await lefts(topics.getByRole("button")));
  await expect.poll(inEachRow).toEqual([4, 1]);
  await caption(
    browser,
    component,
    "押す前：wrap は「wrap」。1 行目に 4 つ、2 行目に 1 つ並ぶ。",
    shown,
  );
  await balance.click();
  await expect.poll(inEachRow).toEqual(canBalance ? [2, 3] : [4, 1]);
  await caption(
    browser,
    component,
    canBalance
      ? "押した後：wrap は「balance」。1 行目に 2 つ、2 行目に 3 つになり、行の長さがそろった。"
      : "押した後：wrap は「balance」。このブラウザーは balance に対応していないので、4 つと 1 つのまま並ぶ。",
    shown,
  );
}
