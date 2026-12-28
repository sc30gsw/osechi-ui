import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vite-plus/test";
import { shortClassNames, withShortNames } from "#/short-class-names.mjs";
import { libraryOutputs } from "#/tests/built-library.ts";

type Rule = [name: string, rule: { ltr: string }, priority: number];

const rule = (name: string, declaration: string): Rule => [
  name,
  { ltr: `.${name}{${declaration}}` },
  3000,
];
const red = rule("sx1e2nbdu", "color:red");
const wide = rule("sxh8yej3", "width:100%");
const tall = rule("sx5yr21d", "height:100%");
const cssOf = (rules: Rule[]) => rules.map(([, { ltr }]) => ltr).join("\n");
const built = (rules: Rule[], css = cssOf(rules)) => {
  const names = shortClassNames("sx", rules, css);
  return { names, css: withShortNames(css, names) };
};
const classes = (css: string): string[] => css.match(/(?<=\.)[\w-]+/g) ?? [];

test("a build numbers the compiled classes in the order of the stylesheet, and gives the scripts the same names", () => {
  const { names, css } = built([red, wide]);
  const [first = "", second = ""] = classes(css);

  expect(css).toBe(`.${first}{color:red}\n.${second}{width:100%}`);
  expect([first.at(-1), second.at(-1)]).toEqual(["0", "1"]);
  expect(first.slice(0, -1)).toBe(second.slice(0, -1));
  expect(withShortNames('({ root: { color: "sx1e2nbdu sx-mt keep-sx1e2nbdu" } })', names)).toBe(
    `({ root: { color: "${first} sx-mt keep-sx1e2nbdu" } })`,
  );
});

test("two builds whose rules differ share no class, so a page that loads both, or an old stylesheet beside a new script, takes no style of the other", () => {
  const before = classes(built([red, wide]).css);
  const after = classes(built([red, tall, wide]).css);

  expect(after.filter((name) => before.includes(name))).toEqual([]);
  expect(classes(built([red, wide]).css)).toEqual(before);
});

test("two builds share no class when only the value of a constant differs, which StyleX writes into the stylesheet and not into the class name", () => {
  const inset = rule("sx1abc12", "inset:var(--constant)");
  const withInset = (value: string) =>
    classes(built([inset], cssOf([inset]).replace("var(--constant)", value)).css);

  expect(withInset("20%")).not.toEqual(withInset("21%"));
});

test("the build renames a class that a rule holds inside a media query, and no word that is not a compiled class", () => {
  const inMedia: Rule = [
    "sxmedia1",
    { ltr: "@media (min-width: 1px){.sxmedia1.sxmedia1{color:red}}" },
    3000,
  ];
  const { css } = built([inMedia, rule("sxh8yej3", "color:var(--sxmedia2)")]);

  expect(css).not.toContain("sxmedia1");
  expect(css).toContain("--sxmedia2");
});

const compiledClassesOf = (dist: string) => [
  ...new Set(
    classes(readFileSync(join(dist, "styles.css"), "utf8")).filter((name) => /^sx(?!-)/.test(name)),
  ),
];

test("in every package, the compiled classes that the scripts apply are those that the stylesheet styles", () => {
  for (const { dist, folder } of libraryOutputs) {
    const styled = compiledClassesOf(dist);
    const beforeTheNumber = styled[0]?.replace(/0$/, "") ?? "";
    const applied = readdirSync(dist, { recursive: true, encoding: "utf8" })
      .filter((file) => /\.jsx?$/.test(file))
      .flatMap((file) => readFileSync(join(dist, file), "utf8").match(/[\w-]+/g) ?? [])
      .filter((word) => word.startsWith(beforeTheNumber));

    expect(beforeTheNumber, folder).toMatch(/^sx(?:[\w-]+-)?\w{4}$/);
    expect(new Set(applied), folder).toEqual(new Set(styled));
  }
});

test("no two packages share a compiled class, and none has a class of StyleX's own prefix, which an app's build writes", () => {
  const all = libraryOutputs.flatMap(({ dist }) => compiledClassesOf(dist));

  expect(libraryOutputs.length).toBeGreaterThan(1);
  expect(new Set(all).size).toBe(all.length);
  expect(all.filter((name) => name.startsWith("x"))).toEqual([]);
});
