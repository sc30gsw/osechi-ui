import type { Locator } from "playwright";

export async function buttonsInEachRow(group: Locator): Promise<number[]> {
  const tops = await group
    .getByRole("button")
    .evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().top));
  return [...new Set(tops)].map((top) => tops.filter((each) => each === top).length);
}
