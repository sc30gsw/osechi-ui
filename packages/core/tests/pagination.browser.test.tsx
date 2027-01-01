import { createPagination, type PaginationReturn } from "@osechi/primitives";
import { render } from "@solidjs/web";
import { createMemo, createSignal, flush, Loading, untrack } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { atRest } from "#/tests/moments.ts";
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

test("an element that getItemProps gives as children, and one that getControlProps gives as icon, is made once for each control", () => {
  const made: string[] = [];
  const Mark = (props: { readonly name: string }) => {
    made.push(untrack(() => props.name));
    return <b>{props.name}</b>;
  };
  using page = shown(() => (
    <Pagination
      data-testid="root"
      total={3}
      getItemProps={(number) => ({ children: <Mark name={`page ${number}`} /> })}
      getControlProps={(control) => ({ icon: <Mark name={control} /> })}
    />
  ));
  expect(made).toEqual(["previous", "page 1", "page 2", "page 3", "next"]);
  expect(page.get("root").textContent).toBe("previouspage 1page 2page 3next");
});

test("inside a shadow root a next control that ends takes no focus from a field of the page around it", () => {
  const field = document.body.appendChild(document.createElement("input"));
  const host = document.body.appendChild(document.createElement("div"));
  const inside = host.attachShadow({ mode: "open" });
  const [active, setActive] = createSignal(1);
  const dispose = render(() => <Pagination total={2} value={active()} />, inside);
  flush();
  const next = () => inside.querySelector<HTMLElement>('[aria-label="Next page"]');

  next()?.focus();
  next()?.click();
  field.focus();
  setActive(2);
  flush();
  expect(document.activeElement, "focus in the page").toBe(field);

  setActive(1);
  flush();
  next()?.focus();
  setActive(2);
  flush();
  expect(inside.activeElement?.textContent, "focus on the control that ends").toBe("2");

  dispose();
  host.remove();
  field.remove();
});

test.for([
  [
    "a press on the page around it",
    () => userEvent.click(document.body, { position: { x: 1, y: 1 } }),
  ],
  [
    "a move of focus to a field and out of it again",
    async () => {
      const field = document.querySelector<HTMLElement>('[aria-label="Field"]');
      field?.focus();
      field?.blur();
    },
  ],
  [
    "a blur and a visit to a field",
    async () => {
      const field = document.querySelector<HTMLElement>('[aria-label="Field"]');
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      field?.focus();
      field?.blur();
    },
  ],
] as const)(
  "a press on the next control that the app refuses is forgotten after %s, so a page the app gives later takes no focus",
  async ([, moveAway]) => {
    const [active, setActive] = createSignal(1);
    using page = shown(() => (
      <>
        <Pagination data-testid="root" total={2} value={active()} m={40} />
        <input aria-label="Field" />
      </>
    ));
    const next = page.get("root").querySelector<HTMLElement>('[aria-label="Next page"]');
    next?.focus();
    await userEvent.keyboard("{Enter}");
    await moveAway();
    expect(document.activeElement).toBe(document.body);
    setActive(2);
    flush();
    expect(document.activeElement).toBe(document.body);
  },
);

test("a press on the next control that the app answers late still gives focus to the active page, also where the browser blurred the control", async () => {
  const [active, setActive] = createSignal(1);
  using page = shown(() => <Pagination data-testid="root" total={2} value={active()} />);
  const next = page.get("root").querySelector<HTMLElement>('[aria-label="Next page"]');
  next?.focus();
  await userEvent.keyboard("{Enter}");
  next?.blur();
  setActive(2);
  flush();
  expect(document.activeElement?.textContent).toBe("2");
});

test("inside a shadow root a refused press is forgotten once focus moves to a field of that root", async () => {
  const host = document.body.appendChild(document.createElement("div"));
  const inside = host.attachShadow({ mode: "open" });
  const [active, setActive] = createSignal(1);
  const dispose = render(
    () => (
      <>
        <Pagination total={2} value={active()} />
        <input />
      </>
    ),
    inside,
  );
  flush();
  const next = inside.querySelector<HTMLElement>('[aria-label="Next page"]');
  next?.focus();
  next?.click();
  const field = inside.querySelector("input");
  field?.focus();
  field?.blur();
  setActive(2);
  flush();
  expect(inside.activeElement).toBe(null);
  dispose();
  host.remove();
});

test.each([
  {
    says: "takes no focus that the user moved away",
    first: 5,
    given: 6,
    leaves: "5",
    moves: (from: HTMLElement) => from.blur(),
    ends: undefined,
  },
  {
    says: "keeps the focus that the user moved to a page that goes",
    first: 1,
    given: 10,
    leaves: "1",
    moves: (_: HTMLElement, pageOf: (name: string) => HTMLElement) => pageOf("3").focus(),
    ends: "10",
  },
])("a page change that waits for its rows $says", async ({ first, given, leaves, moves, ends }) => {
  const [active, setActive] = createSignal(first);
  const { promise, resolve } = Promise.withResolvers<string>();
  const Rows = () => {
    const rows = createMemo(() => (active() === first ? "First rows" : promise));
    return <p>{rows()}</p>;
  };
  using page = shown(() => (
    <>
      <Pagination data-testid="root" total={20} value={active()} />
      <Loading fallback={<p>Loading</p>}>
        <Rows />
      </Loading>
    </>
  ));
  const pageOf = (name: string) => {
    const found = [...page.get("root").querySelectorAll("button")].find(
      (each) => each.textContent === name,
    );
    if (found === undefined) throw new Error(`the pagination shows no page ${name}.`);
    return found;
  };
  pageOf(leaves).focus();
  setActive(given);
  flush();
  moves(pageOf(leaves), pageOf);
  resolve("More rows");
  await expect
    .poll(() => page.get("root").querySelector("[data-active]")?.textContent)
    .toBe(String(given));
  await atRest();
  const focused = document.activeElement;
  expect(focused === document.body ? undefined : focused?.textContent).toBe(ends);
});

test("inside a shadow root of another document a control that ends, and a page that goes, give their focus to the last page", () => {
  const frame = document.body.appendChild(document.createElement("iframe"));
  const other = frame.contentDocument;
  if (other === null) throw new Error("the frame has no document.");
  const inside = other.body.appendChild(other.createElement("div")).attachShadow({ mode: "open" });
  const [active, setActive] = createSignal(4);
  const [total, setTotal] = createSignal(5);
  const dispose = render(() => <Pagination total={total()} value={active()} />, inside);
  flush();
  inside.querySelector<HTMLElement>('[aria-label="Next page"]')?.focus();
  setActive(5);
  flush();
  expect(inside.activeElement?.textContent, "a control that ends").toBe("5");
  setTotal(3);
  flush();
  expect(inside.activeElement?.textContent, "a page that goes").toBe("3");
  dispose();
  frame.remove();
});
