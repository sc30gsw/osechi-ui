import axe from "axe-core";
import { afterEach, expect, test } from "vite-plus/test";
import { colorContrastRule } from "../../../tests/support/contrast-exceptions.ts";
import { colorContrastRuleOf } from "../../../tests/support/contrast-rule.ts";

test.each(["label", "description", "section"])(
  "faint text in the %s of a NavLink is a contrast violation, unless the link is the active one, whose colours a table excuses",
  async (part) => {
    const link = (state: string) =>
      `<a class="osechi-NavLink-root osechic-primary" data-variant="light" ${state} href="#"><span class="osechi-NavLink-${part}" style="color: #bbb">Faint</span></a>`;
    document.body.innerHTML = `<main style="background: #fff">${link("")}${link("data-active")}${link('aria-current="page"')}</main>`;
    axe.configure({ rules: [colorContrastRule] });

    const { violations } = await axe.run(document.body, { runOnly: [colorContrastRule.id] });

    expect(violations.flatMap(({ nodes }) => nodes)).toHaveLength(1);
  },
);

afterEach(() => {
  axe.reset();
  document.body.replaceChildren();
});

test("faint text of a control in a TableOfContents is a contrast violation, unless the control is the active one, whose colours a table excuses", async () => {
  const control = (state: string) =>
    `<button class="osechi-TableOfContents-control" ${state} style="color: #bbb">Faint</button>`;
  document.body.innerHTML = `<main style="background: #fff"><div class="osechi-TableOfContents-root osechic-primary" data-variant="filled">${control("")}${control("data-active")}</div></main>`;
  axe.configure({ rules: [colorContrastRule] });

  const { violations } = await axe.run(document.body, { runOnly: [colorContrastRule.id] });

  expect(violations.flatMap(({ nodes }) => nodes)).toHaveLength(1);
});

test.each([
  ["a plain element", ""],
  ["the day of today", 'class="osechi-Day-root" data-today data-highlight-today'],
  ["a selected day", 'class="osechi-Day-root" data-selected'],
])("faint text beside %s is a contrast violation", async (_, attributes) => {
  document.body.innerHTML = `<main style="background: #fff"><button ${attributes}>1</button><p style="color: #bbb">Faint</p></main>`;
  axe.configure({ rules: [colorContrastRule] });

  const { violations, incomplete } = await axe.run(document.body, {
    runOnly: [colorContrastRule.id],
  });

  expect(incomplete).toEqual([]);
  expect(violations.flatMap(({ nodes }) => nodes.map(({ target }) => target))).toEqual([["p"]]);
});

test("an excused part excuses the text it isolates, and no other part's", async () => {
  document.body.innerHTML = `<main style="background: #fff; color: #bbb"><div class="osechi-StatDiff-root"><bdi>+4.1%</bdi></div><div><bdi>Faint</bdi></div></main>`;
  axe.configure({ rules: [colorContrastRule] });

  const { violations } = await axe.run(document.body, { runOnly: [colorContrastRule.id] });

  expect(violations.flatMap(({ nodes }) => nodes.map(({ target }) => target))).toEqual([
    ["div:nth-child(2) > bdi"],
  ]);
});

const matcherOfAxe = axe.utils as unknown as {
  readonly getFlattenedTree: (root: Element) => unknown;
  readonly querySelectorAll: (tree: unknown, selector: string) => unknown[];
};

const drawn = [
  ".a[data-x]",
  ".a:not(.c .a)",
  ".c > .b.a",
  '.b[data-variant="filled"]',
  "[data-x] i",
] as const;

test("the rule leaves out the same elements as a list of every exception and every label in it", () => {
  const { selector } = colorContrastRuleOf([
    {
      exceptions: drawn.map((drawnIn) => ({
        foreground: "red",
        background: "white",
        scheme: "light",
        kind: "text",
        drawnIn,
      })),
      labels: ["l", "m *", "l > i"],
      labelsWhenFilled: ["n"],
      labelsUnder: { condition: "[data-y]", labels: ["o"] },
      inactiveText: [".p[data-x], .q"],
    },
  ]);
  const everyOne = [
    ...drawn.flatMap((each) => [
      each,
      `${each} > bdi`,
      `${each} .l`,
      `${each} .m *`,
      `${each} .l > i`,
      `${each}[data-y] .o`,
    ]),
    `${drawn[3]} .n`,
    ".p[data-x]",
    ".q",
  ].join(", ");
  const written = [
    '<div class="a" data-x>',
    '<div class="a b" data-y>',
    '<div class="b" data-variant="filled">',
    '<div class="c">',
    '<div class="m">',
    "<bdi>",
    '<i class="l">',
    '<i class="o n">',
    '<i class="p" data-x>',
    '<i class="q">',
  ];
  const closed = (tag: string) => `</${tag.slice(1, tag.startsWith("<i") ? 2 : 4)}>`;
  const nested = ([first, ...rest]: readonly string[]): string =>
    first === undefined ? "" : `${first}${nested(rest)}${closed(first)}`;
  document.body.innerHTML = written
    .flatMap((a) => written.flatMap((b) => written.map((c) => nested([a, b, c]))))
    .join("");
  const elements = [...document.body.querySelectorAll("*")];
  const leftOut = elements.filter((element) => element.matches(everyOne));

  expect(leftOut.length).toBeGreaterThan(100);
  expect(elements.filter((element) => !element.matches(selector))).toEqual(leftOut);
  axe.setup(document.body);
  try {
    expect(
      matcherOfAxe.querySelectorAll(matcherOfAxe.getFlattenedTree(document.body), selector),
    ).toHaveLength(elements.length + 1 - leftOut.length);
  } finally {
    axe.teardown();
  }
});

test("with nothing to leave out, the rule reads every element", () => {
  expect(colorContrastRuleOf([]).selector).toBe("*");
});
