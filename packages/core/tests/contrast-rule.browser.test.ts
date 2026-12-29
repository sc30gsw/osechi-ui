import axe from "axe-core";
import { afterEach, expect, test } from "vite-plus/test";
import { colorContrastRule } from "../../../tests/support/contrast-exceptions.ts";

afterEach(() => {
  axe.reset();
  document.body.replaceChildren();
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
