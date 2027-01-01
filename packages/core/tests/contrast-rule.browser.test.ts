import axe from "axe-core";
import { afterEach, expect, test } from "vite-plus/test";
import { violationsIn } from "../../../tests/support/axe-with-our-rules.ts";
import { colorContrastRule } from "../../../tests/support/contrast-exceptions.ts";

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

test("the shared scan reports faint text, leaves out what a table excuses, and leaves the page as it was", async () => {
  const link = (state: string) =>
    `<a class="osechi-NavLink-root osechic-primary" data-variant="light" ${state} href="#"><span class="osechi-NavLink-label" style="color: #bbb">Faint</span></a>`;
  document.body.innerHTML = `<main style="background: #fff">${link("")}${link("data-active")}</main>`;
  const before = document.body.innerHTML;

  const violations = await violationsIn(document.body);

  expect(
    violations.filter(({ id }) => id === colorContrastRule.id).flatMap(({ nodes }) => nodes),
  ).toHaveLength(1);
  expect(document.body.innerHTML).toBe(before);
});
