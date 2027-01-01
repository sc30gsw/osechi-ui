import postcss from "postcss";
import { expect, test } from "vite-plus/test";
import { colorRules } from "#/src/color-rules.ts";

function declarationsBySelector() {
  const found = new Map<string, ReadonlyMap<string, string>>();
  postcss.parse(colorRules()).walkRules(({ selector, nodes }) => {
    const declared = nodes.filter((node) => node.type === "decl");
    found.set(selector, new Map(declared.map(({ prop, value }) => [prop, value])));
  });
  return found;
}

const rules = declarationsBySelector();
const slotsOf = (selector: string) =>
  ["background", "hover", "color", "border", "image"].map((slot) =>
    rules.get(selector)?.get(`--osechic-variant-${slot}`),
  );

test("a slot of a variant takes the page's colour, a shade of the palette or a keyword", () => {
  expect(slotsOf('.osechic[data-variant="default"]')).toEqual([
    "var(--osechi-color-raised)",
    "var(--osechi-color-raised-hover)",
    "var(--osechi-color-text)",
    "transparent",
    "none",
  ]);
  expect(slotsOf('.osechic[data-variant="light"]')).toEqual([
    "var(--osechic-shade-1)",
    "var(--osechic-shade-2)",
    "var(--osechic-shade-9)",
    "transparent",
    "none",
  ]);
  expect(slotsOf('.osechic[data-variant="gradient"]').at(-1)).toMatch(/^linear-gradient\(/);
});

test("a colour outside the palettes gives a variant the colour itself or a mix of it", () => {
  expect(slotsOf('.osechic-shade[data-variant="outline"]')).toEqual([
    "transparent",
    "color-mix(in oklab, var(--osechic-color) 5%, transparent)",
    "var(--osechic-color)",
    "var(--osechic-color)",
    "none",
  ]);
});

test("the primary palette is blue in each scheme, and each palette names its own shades", () => {
  const primary = rules.get(":root,[data-osechi-color-scheme]");
  const red = rules.get(".osechic-red");
  for (const shade of Array.from({ length: 10 }, (_, index) => index)) {
    expect(primary?.get(`--osechi-color-primary-${shade}`)).toBe(
      `var(--osechi-color-blue-${shade})`,
    );
    expect(red?.get(`--osechic-shade-${shade}`)).toBe(`var(--osechi-color-red-${shade})`);
  }
});

test("each shade that a variant reads is declared for a palette and for a colour outside them", () => {
  const readBy = (selector: string) =>
    slotsOf(selector).flatMap((value) => value?.match(/--osechic-shade-[\w-]+/g) ?? []);
  const shadesOf = (...selectors: string[]) =>
    selectors.flatMap((selector) => [...(rules.get(selector)?.keys() ?? [])]);
  const variants = [...rules.keys()].filter((selector) => selector.includes("[data-variant="));
  const reads = (className: string) =>
    variants.filter((selector) => selector.startsWith(`${className}[`)).flatMap(readBy);

  for (const className of [".osechic", ".osechic-shade"]) {
    expect(reads(className), className).not.toEqual([]);
  }
  expect(shadesOf(".osechic-blue")).toEqual(expect.arrayContaining(reads(".osechic")));
  expect(shadesOf(".osechic-shade", ".osechic-custom")).toEqual(
    expect.arrayContaining(reads(".osechic-shade")),
  );
});

test("a coloured part with no variant shows its page, and white text stays white", () => {
  expect(slotsOf(".osechic")).toEqual([
    "transparent",
    "var(--osechic-variant-background)",
    "currentColor",
    "transparent",
    "none",
  ]);
  expect(rules.get(".osechic-white-text")?.get("--osechic-shade-contrast")).toBe(
    "var(--osechi-color-white,#fff)",
  );
});
