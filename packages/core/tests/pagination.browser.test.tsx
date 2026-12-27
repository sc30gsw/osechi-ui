import { createPagination, type PaginationReturn } from "@osechi/primitives";
import { flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { library, shown } from "#/tests/popover-pages.tsx";

const { Pagination } = library;

test("a Pagination and the app move the one page of a createPagination given as controller", async () => {
  const heard: number[] = [];
  let pages: PaginationReturn | undefined;
  const Page = () => {
    pages = createPagination({
      total: 12,
      initialPage: 5,
      startValue: 3,
      onChange: (page) => heard.push(page),
    });
    return (
      <>
        <output data-testid="page">{pages.active()}</output>
        <Pagination withEdges data-testid="root" controller={pages} />
      </>
    );
  };
  using page = shown(() => <Page />);
  const control = (name: string) =>
    page.get("root").querySelector<HTMLButtonElement>(`[aria-label="${name}"]`);
  const seen = () => [
    page.get("page").textContent,
    page.get("root").querySelector('[aria-current="page"]')?.textContent,
    control("Previous page")?.disabled,
    control("Next page")?.disabled,
  ];
  expect(seen()).toEqual(["5", "5", false, false]);

  await userEvent.click(control("Next page") as HTMLElement);
  await expect.poll(seen).toEqual(["6", "6", false, false]);

  pages?.last();
  flush();
  expect(seen()).toEqual(["12", "12", false, true]);

  await userEvent.click(control("First page") as HTMLElement);
  await expect.poll(seen).toEqual(["3", "3", true, false]);
  expect(heard).toEqual([6, 12, 3]);
});

test("Enter on the next control moves on to the last page, and focus with it", async () => {
  using page = shown(() => <Pagination data-testid="root" total={3} />);
  const root = page.get("root");
  root.querySelector<HTMLElement>('[aria-label="Next page"]')?.focus();
  await userEvent.keyboard("{Enter}");
  expect(document.activeElement?.getAttribute("aria-label")).toBe("Next page");
  await userEvent.keyboard("{Enter}");
  await expect.poll(() => document.activeElement?.textContent).toBe("3");
  expect(document.activeElement?.getAttribute("aria-current")).toBe("page");
});

function* mediaRulesIn(rules: CSSRuleList): Generator<CSSMediaRule> {
  for (const rule of rules) {
    if (rule instanceof CSSMediaRule) yield rule;
    if (rule instanceof CSSGroupingRule) yield* mediaRulesIn(rule.cssRules);
  }
}

function asIf(query: string): Disposable {
  const rules = [...document.styleSheets]
    .flatMap((sheet) => [...mediaRulesIn(sheet.cssRules)])
    .filter(({ media }) => media.mediaText === query);
  expect(rules, query).not.toEqual([]);
  for (const { media } of rules) media.mediaText = "all";
  return {
    [Symbol.dispose]: () => {
      for (const { media } of rules) media.mediaText = query;
    },
  };
}

test("in forced colours, which drop the background of the active page, a border of two pixels marks it and no other page", () => {
  using page = shown(() => <Pagination data-testid="root" total={3} defaultValue={2} />);
  const pages = [...page.get("root").querySelectorAll("button:not([aria-label])")];
  const borders = () =>
    pages.map((each) => {
      const { borderTopStyle, borderTopWidth } = getComputedStyle(each);
      return borderTopStyle === "none" ? "0px" : borderTopWidth;
    });
  expect(borders()).toEqual(["0px", "0px", "0px"]);
  using _ = asIf("(forced-colors: active)");
  expect(borders()).toEqual(["0px", "2px", "0px"]);
});

test("on a touch screen a control takes presses 44 pixels high and up to the next control, and is drawn as large as elsewhere", () => {
  using page = shown(() => <Pagination data-testid="root" total={3} m={20} />);
  const second = [...page.get("root").querySelectorAll("button")].find(
    ({ textContent }) => textContent === "2",
  ) as HTMLElement;
  const { left, right, top, bottom, height } = second.getBoundingClientRect();
  const middle = (left + right) / 2;
  const reached = () => ({
    above: document.elementFromPoint(middle, top - 5) === second,
    below: document.elementFromPoint(middle, bottom + 5) === second,
    before: document.elementFromPoint(left - 1, (top + bottom) / 2) === second,
    after: document.elementFromPoint(right + 1, (top + bottom) / 2) === second,
  });
  expect(reached()).toEqual({ above: false, below: false, before: false, after: false });
  using _ = asIf("(pointer: coarse)");
  expect(reached()).toEqual({ above: true, below: true, before: true, after: true });
  expect(second.getBoundingClientRect().height).toBe(height);
});

test("on a touch screen the rows of a wrapped Pagination stand apart, so a press on a page reaches that page and none of the next row", () => {
  using page = shown(() => (
    <Pagination
      data-testid="root"
      size="xs"
      withEdges
      total={20}
      defaultValue={10}
      siblings={2}
      w={288}
      m={30}
    />
  ));
  const controls = [...page.get("root").querySelectorAll("button")];
  const tops = () => [...new Set(controls.map((each) => each.getBoundingClientRect().top))];
  const heightOfARow = 22;
  const [first = 0, second = 0] = tops();
  expect(tops()).toHaveLength(2);
  expect(second - first, "with a mouse, the gap alone").toBeCloseTo(heightOfARow + 4, 1);
  using _ = asIf("(pointer: coarse)");
  const missed = controls.flatMap((each) => {
    const { left, right, top } = each.getBoundingClientRect();
    return [-10, 1, heightOfARow / 2, heightOfARow - 1, heightOfARow + 10]
      .filter(
        (y) => document.elementFromPoint((left + right) / 2, top + y)?.closest("button") !== each,
      )
      .map((y) => `${each.getAttribute("aria-label") ?? each.textContent} at ${y}`);
  });
  expect(missed).toEqual([]);
});

test("on a touch screen a gap wider than the room for a finger stays, and so does the height of a single row", () => {
  using page = shown(() => (
    <>
      <Pagination data-testid="wide" size="xs" total={9} siblings={9} gap={60} w={200} />
      <Pagination data-testid="single" size="xs" total={3} />
    </>
  ));
  const [first, second] = [
    ...new Set(
      [...page.get("wide").querySelectorAll("button")].map(
        (each) => each.getBoundingClientRect().top,
      ),
    ),
  ];
  using _ = asIf("(pointer: coarse)");
  expect(second - first).toBeCloseTo(82, 1);
  expect(page.get("single").getBoundingClientRect().height).toBeCloseTo(22, 1);
});
