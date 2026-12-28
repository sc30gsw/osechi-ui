import { createComponent, render } from "@solidjs/web";
import { afterAll, beforeAll, expect, test } from "vite-plus/test";
import { page } from "vite-plus/test/browser";
import type * as Library from "#/src/index.ts";
import { canonicalStylePropNames, stylePropTable, takesAClass } from "#/src/style-prop-table.ts";
import { flexVariables } from "#/src/Flex.variables.ts";
import { spaceVariables } from "#/src/Space.variables.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const widths = { narrow: 500, wide: 1200 } as const;

type Rendered = "Flex" | "Space" | "Box";

type Case = {
  readonly what: string;
  readonly component: Rendered;
  readonly props: Readonly<Record<string, unknown>>;
  readonly parent: string;
  readonly property: string;
  readonly narrow: string;
  readonly wide: string;
};

function flexRenderedAs(component: { readonly name: string }, ownGap: string): Case {
  return {
    what: `a Flex rendered as ${component.name} keeps the gap of ${component.name} at its base and takes its own at md`,
    component: "Flex",
    props: { component, gap: { md: "2rem" } },
    parent: "",
    property: "row-gap",
    narrow: ownGap,
    wide: "32px",
  };
}

const cases: Case[] = [
  {
    what: "a Flex variable keyword at its base gives way to a value at md",
    component: "Flex",
    props: { align: { base: "initial", md: "center" } },
    parent: "align-items: end",
    property: "align-items",
    narrow: "normal",
    wide: "center",
  },
  {
    what: "a Flex variable value at its base gives way to a keyword at md",
    component: "Flex",
    props: { align: { base: "center", md: "revert-layer" } },
    parent: "align-items: end",
    property: "align-items",
    narrow: "center",
    wide: "normal",
  },
  {
    what: "a Flex variable inherit at its base gives way to a value at md",
    component: "Flex",
    props: { direction: { base: "inherit", md: "row" } },
    parent: "flex-direction: column-reverse",
    property: "flex-direction",
    narrow: "column-reverse",
    wide: "row",
  },
  {
    what: "a Flex variable value at its base gives way to inherit at md",
    component: "Flex",
    props: { direction: { base: "row", md: "inherit" } },
    parent: "flex-direction: column-reverse",
    property: "flex-direction",
    narrow: "row",
    wide: "column-reverse",
  },
  {
    what: "a Flex variable value at its base gives way to unset at md",
    component: "Flex",
    props: { direction: { base: "column", md: "unset" } },
    parent: "flex-direction: column-reverse",
    property: "flex-direction",
    narrow: "column",
    wide: "row",
  },
  {
    what: "a Flex gap of two values sets the row gap from the first, at its base and at md",
    component: "Flex",
    props: { gap: { base: "1rem 2rem", md: "3rem 4rem" } },
    parent: "",
    property: "row-gap",
    narrow: "16px",
    wide: "48px",
  },
  {
    what: "a Flex gap of two values sets the column gap from the second, at its base and at md",
    component: "Flex",
    props: { gap: { base: "1rem 2rem", md: "3rem 4rem" } },
    parent: "",
    property: "column-gap",
    narrow: "32px",
    wide: "64px",
  },
  {
    what: "a Flex rowGap at its base alone beats a gap at md",
    component: "Flex",
    props: { gap: { base: "1rem 2rem", md: "3rem 4rem" }, rowGap: 4 },
    parent: "",
    property: "row-gap",
    narrow: "4px",
    wide: "4px",
  },
  {
    what: "a Flex columnGap at its base alone beats a gap at md",
    component: "Flex",
    props: { gap: { base: "1rem 2rem", md: "3rem 4rem" }, columnGap: 4 },
    parent: "",
    property: "column-gap",
    narrow: "4px",
    wide: "4px",
  },
  {
    what: "a Flex gap inherit at its base gives way to a value at md",
    component: "Flex",
    props: { gap: { base: "inherit", md: "2rem" } },
    parent: "gap: 5px",
    property: "row-gap",
    narrow: "5px",
    wide: "32px",
  },
  flexRenderedAs(library.Group, "16px"),
  flexRenderedAs(library.Stack, "16px"),
  flexRenderedAs(library.SimpleGrid, "16px"),
  flexRenderedAs(library.InputWrapper, "4px"),
  {
    what: "a Space variable keyword at its base gives way to a value at md",
    component: "Space",
    props: { h: { base: "inherit", md: 40 } },
    parent: "display: flex; min-height: 10px",
    property: "min-height",
    narrow: "10px",
    wide: "40px",
  },
  {
    what: "a Space variable value at its base gives way to a keyword at md",
    component: "Space",
    props: { h: { base: 40, md: "initial" } },
    parent: "display: flex; min-height: 10px",
    property: "min-height",
    narrow: "40px",
    wide: "auto",
  },
  {
    what: "a Space variable unset at its base gives way to a value at md",
    component: "Space",
    props: { h: { base: "unset", md: 40 } },
    parent: "display: flex; min-height: 10px",
    property: "min-height",
    narrow: "auto",
    wide: "40px",
  },
  {
    what: "a Space mih given only revert-layer at md replaces h at every width",
    component: "Space",
    props: { h: 40, mih: { md: "revert-layer" } },
    parent: "display: flex; min-height: 10px",
    property: "min-height",
    narrow: "auto",
    wide: "auto",
  },
  {
    what: "a style prop keyword at its base gives way to a value at md",
    component: "Box",
    props: { mih: { base: "inherit", md: 40 } },
    parent: "display: flex; min-height: 10px",
    property: "min-height",
    narrow: "10px",
    wide: "40px",
  },
  {
    what: "a style prop value at its base gives way to a keyword at md",
    component: "Box",
    props: { mih: { base: 40, md: "initial" } },
    parent: "display: flex; min-height: 10px",
    property: "min-height",
    narrow: "40px",
    wide: "auto",
  },
  {
    what: "a style prop on a property that is not inherited takes unset as its initial value",
    component: "Box",
    props: { pos: { base: "unset", md: "absolute" } },
    parent: "position: relative",
    property: "position",
    narrow: "static",
    wide: "absolute",
  },
  {
    what: "a style prop on an inherited property takes unset as the parent's value",
    component: "Box",
    props: { ta: { base: "left", md: " Unset " } },
    parent: "text-align: center",
    property: "text-align",
    narrow: "left",
    wide: "center",
  },
  {
    what: "an outer inherit wins over an inner initial of the component it is rendered as",
    component: "Box",
    props: {
      ta: "inherit",
      component: (given: object) => createComponent(library.Text, { ...given, ta: "initial" }),
    },
    parent: "text-align: center",
    property: "text-align",
    narrow: "center",
    wide: "center",
  },
  {
    what: "with unstyled, a Flex variable value still sets its property",
    component: "Flex",
    props: { unstyled: true, direction: "column" },
    parent: "flex-direction: column-reverse",
    property: "flex-direction",
    narrow: "column",
    wide: "column",
  },
  {
    what: "with unstyled, a Flex variable keyword still sets its property, as its value does",
    component: "Flex",
    props: { unstyled: true, direction: "inherit" },
    parent: "flex-direction: column-reverse",
    property: "flex-direction",
    narrow: "column-reverse",
    wide: "column-reverse",
  },
  {
    what: "with unstyled, a Flex gap still sets the column gap, at its base and at md",
    component: "Flex",
    props: { unstyled: true, gap: { base: "1rem 2rem", md: "3rem 4rem" } },
    parent: "",
    property: "column-gap",
    narrow: "32px",
    wide: "64px",
  },
  {
    what: "with unstyled, a Flex rowGap at its base alone still beats a gap at md",
    component: "Flex",
    props: { unstyled: true, gap: { base: "1rem 2rem", md: "3rem 4rem" }, rowGap: 4 },
    parent: "",
    property: "row-gap",
    narrow: "4px",
    wide: "4px",
  },
];

const stylesheet = document.createElement("link");

beforeAll(async () => {
  stylesheet.rel = "stylesheet";
  stylesheet.href = new URL("../dist/styles.css", import.meta.url).href;
  const loaded = new Promise((resolve, reject) => {
    stylesheet.addEventListener("load", resolve);
    stylesheet.addEventListener("error", reject);
  });
  document.head.append(stylesheet);
  await loaded;
});

afterAll(() => stylesheet.remove());

test.for(cases)(
  "$what: $property computes $narrow at a narrow viewport and $wide at a wide one",
  { tags: ["rule:component-takes-style-prop"] },
  async ({ component, props, parent, property, narrow, wide }) => {
    const host = document.createElement("div");
    host.style.cssText = parent;
    document.body.append(host);
    const dispose = render(
      () => createComponent(library[component], { ...props, "data-probe": "" }),
      host,
    );
    const probe = host.querySelector("[data-probe]");
    const computed = async (width: number) => {
      await page.viewport(width, 800);
      return probe === null ? "no element" : getComputedStyle(probe).getPropertyValue(property);
    };

    try {
      expect({ narrow: await computed(widths.narrow), wide: await computed(widths.wide) }).toEqual({
        narrow,
        wide,
      });
    } finally {
      dispose();
      host.remove();
    }
  },
);

const propertiesOfVariables = [flexVariables, spaceVariables].flatMap(({ rows }) =>
  Object.values(rows).flatMap((row) => ("property" in row ? [row.property] : [])),
);
const readProperties = [
  ...new Set<string>([
    ...canonicalStylePropNames.map((name) => stylePropTable[name].property),
    ...propertiesOfVariables,
  ]),
];
const samples =
  "7px 0.5 7 red center uppercase italic absolute column wrap block underline cursive no-repeat fixed".split(
    " ",
  );

test.for(readProperties)(
  "initial on %s takes a class exactly when unset gives it another value, since a property that reads no value is unset",
  { tags: ["rule:component-takes-style-prop"] },
  (property) => {
    const parent = document.createElement("div");
    const child = document.createElement("div");
    parent.style.cssText = "display: flex; align-items: start";
    parent.append(child);
    document.body.append(parent);
    const childWith = (value: string) => {
      child.style.setProperty(property, value);
      return getComputedStyle(child).getPropertyValue(property);
    };
    const sample = samples.find((each) => {
      parent.style.setProperty(property, each);
      return childWith("inherit") !== childWith("initial");
    });

    try {
      expect(sample, `a value whose inherit and initial differ for ${property}`).toBeDefined();
      expect(childWith("initial") !== childWith("unset")).toBe(takesAClass(property, "initial"));
    } finally {
      parent.remove();
    }
  },
);
