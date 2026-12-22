import { expect } from "vite-plus/test";
import { brandShades, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import {
  type FunctionEntry,
  type FunctionSpec,
  linkRoot,
  type Props,
  type Reference,
} from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "component",
    "mod",
    "variant",
    "size",
    "renderRoot",
    "class",
    "style",
    "ref",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
  factory: false,
} as const satisfies Reference;

type BoxEntry = FunctionEntry<typeof reference>;

const content = "Content";

const shared = sharedSuite({
  component: "Box",
  reference,
  fixture: (props) => unbuilt("Box", props, content),
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "holds",
    size: "holds",
    attributes: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    renderRoot: "holds",
  },
});

const { salmon, olive } = testColours;

function classNames(value: unknown): string[] {
  if (typeof value === "string") return value.split(/\s+/).filter(Boolean);
  if (Array.isArray(value)) return value.flatMap(classNames);
  if (typeof value === "object" && value !== null) {
    return Object.entries(value).flatMap(([name, on]) => (on === true ? [name] : []));
  }
  return [];
}

function articleRoot({ class: given, ...props }: Props): HTMLElement {
  const article = document.createElement("article");
  article.classList.add(...classNames(given));
  for (const [name, value] of Object.entries(props)) {
    if (typeof value === "string") article.setAttribute(name, value);
  }
  return article;
}

const breakpointPixels = { xs: 576, sm: 768, md: 992, lg: 1200, xl: 1408 } as const;

const themedFonts = {
  fontFamily: "Georgia, serif",
  fontFamilyMonospace: "Courier, monospace",
  headings: { fontFamily: "Impact, sans-serif" },
} as const;

const fontFamilyKeywords = [
  ["text", themedFonts.fontFamily],
  ["mono", themedFonts.fontFamilyMonospace],
  ["monospace", themedFonts.fontFamilyMonospace],
  ["heading", themedFonts.headings.fontFamily],
  ["headings", themedFonts.headings.fontFamily],
] as const;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

function probed(root: HTMLElement, property: string, value: string): string {
  const probe = document.createElement("div");
  probe.style.setProperty(property, value);
  root.after(probe);
  const found = getComputedStyle(probe).getPropertyValue(property);
  probe.remove();
  return found;
}

const computed = (root: HTMLElement, property: string) =>
  getComputedStyle(root).getPropertyValue(property);

const scaleKeys = ["xs", "sm", "md", "lg", "xl"] as const;
const headingKeys = ["h1", "h2", "h3", "h4", "h5", "h6"] as const;

const themedScales = {
  spacing: { xs: "3px", sm: "5px", md: "7px", lg: "11px", xl: "13px" },
  radius: { xs: "2px", sm: "4px", md: "6px", lg: "8px", xl: "10px" },
  fontSizes: {
    xs: "9px",
    sm: "11px",
    md: "13px",
    lg: "17px",
    xl: "19px",
    h1: "41px",
    h2: "37px",
    h3: "31px",
    h4: "29px",
    h5: "23px",
    h6: "21px",
  },
  lineHeights: {
    xs: "14px",
    sm: "16px",
    md: "18px",
    lg: "22px",
    xl: "24px",
    h1: "46px",
    h2: "42px",
    h3: "36px",
    h4: "34px",
    h5: "28px",
    h6: "26px",
  },
} as const;

const brandShade = { 3: olive, 5: "rgb(255, 107, 107)", 6: salmon, 7: "rgb(240, 62, 62)" } as const;
const themedBlackAndWhite = { white: "rgb(250, 250, 250)", black: "rgb(5, 5, 5)" } as const;
const withBrand = { colors: { brand: brandShades } } as const;

function valuesAfterUpdates(
  root: HTMLElement,
  update: (props: Props) => void,
  prop: string,
  property: string,
  cases: readonly (readonly [given: unknown, expected: string])[],
): [string, string][] {
  return cases.map(([given]) => {
    update({ [prop]: given });
    return [String(given), computed(root, property)];
  });
}

const expectedOf = (cases: readonly (readonly [given: unknown, expected: string])[]) =>
  cases.map(([given, expected]) => [String(given), expected]);

type StyleProp = readonly [
  prop: string,
  value: string | number,
  properties: readonly string[],
  computed: string,
];

const sides = (property: string) =>
  [`${property}-top`, `${property}-right`, `${property}-bottom`, `${property}-left`] as const;
const inline = (property: string) => [`${property}-left`, `${property}-right`] as const;
const block = (property: string) => [`${property}-top`, `${property}-bottom`] as const;

const stylePropGroups: readonly (readonly [
  group: string,
  area: string,
  props: readonly StyleProp[],
])[] = [
  [
    "margin",
    "margins",
    [
      ["m", 1, sides("margin"), "1px"],
      ["mx", 2, inline("margin"), "2px"],
      ["my", 3, block("margin"), "3px"],
      ["mt", 4, ["margin-top"], "4px"],
      ["mb", 5, ["margin-bottom"], "5px"],
      ["ml", 6, ["margin-left"], "6px"],
      ["mr", 7, ["margin-right"], "7px"],
      ["ms", 8, ["margin-left"], "8px"],
      ["me", 9, ["margin-right"], "9px"],
      ["mis", 10, ["margin-left"], "10px"],
      ["mie", 11, ["margin-right"], "11px"],
    ],
  ],
  [
    "padding",
    "paddings",
    [
      ["p", 1, sides("padding"), "1px"],
      ["px", 2, inline("padding"), "2px"],
      ["py", 3, block("padding"), "3px"],
      ["pt", 4, ["padding-top"], "4px"],
      ["pb", 5, ["padding-bottom"], "5px"],
      ["pl", 6, ["padding-left"], "6px"],
      ["pr", 7, ["padding-right"], "7px"],
      ["ps", 8, ["padding-left"], "8px"],
      ["pe", 9, ["padding-right"], "9px"],
      ["pis", 10, ["padding-left"], "10px"],
      ["pie", 11, ["padding-right"], "11px"],
    ],
  ],
  [
    "colour and opacity",
    "colors",
    [
      ["c", salmon, ["color"], salmon],
      ["bg", olive, ["background-color"], olive],
      ["opacity", 0.5, ["opacity"], "0.5"],
    ],
  ],
  [
    "font and text",
    "fonts",
    [
      ["ff", "Georgia, serif", ["font-family"], "Georgia, serif"],
      ["fz", 13, ["font-size"], "13px"],
      ["fw", 700, ["font-weight"], "700"],
      ["lts", 3, ["letter-spacing"], "3px"],
      ["ta", "center", ["text-align"], "center"],
      ["lh", "21px", ["line-height"], "21px"],
      ["fs", "italic", ["font-style"], "italic"],
      ["tt", "uppercase", ["text-transform"], "uppercase"],
      ["td", "underline", ["text-decoration-line"], "underline"],
    ],
  ],
  [
    "size",
    "sizes",
    [
      ["w", 11, ["width"], "11px"],
      ["miw", 12, ["min-width"], "12px"],
      ["maw", 13, ["max-width"], "13px"],
      ["h", 14, ["height"], "14px"],
      ["mih", 15, ["min-height"], "15px"],
      ["mah", 16, ["max-height"], "16px"],
    ],
  ],
  [
    "border and background",
    "borders-and-background",
    [
      ["bd", `2px solid ${salmon}`, sides("border").map((side) => `${side}-width`), "2px"],
      ["bdrs", 7, ["border-top-left-radius", "border-bottom-right-radius"], "7px"],
      ["bgsz", "10px 20px", ["background-size"], "10px 20px"],
      ["bgp", "30px 40px", ["background-position"], "30px 40px"],
      ["bgr", "no-repeat", ["background-repeat"], "no-repeat"],
      ["bga", "fixed", ["background-attachment"], "fixed"],
    ],
  ],
  [
    "position and display",
    "position",
    [
      ["pos", "relative", ["position"], "relative"],
      ["top", 1, ["top"], "1px"],
      ["left", 2, ["left"], "2px"],
      ["bottom", 3, ["bottom"], "3px"],
      ["right", 4, ["right"], "4px"],
      ["inset", 5, ["top", "right", "bottom", "left"], "5px"],
      ["display", "flex", ["display"], "flex"],
      ["flex", "1 1 7px", ["flex-basis"], "7px"],
    ],
  ],
];

function stylePropEntry(group: string, area: string, props: readonly StyleProp[]): BoxEntry {
  return {
    id: `Box.style-props.${area}`,
    says: `the style props of ${group}, ${props.map(([prop]) => prop).join(", ")}, each set their properties on the root, which take back their values when the prop is taken away`,
    about: "every part",
    fixture: fixture("Box", {}, content),
    assert: ({ root, update }) => {
      const valuesOf = (properties: readonly string[]) =>
        properties.map((property) => getComputedStyle(root).getPropertyValue(property));
      for (const [prop, value, properties, computed] of props) {
        const baseline = valuesOf(properties);
        update({ [prop]: value });
        expect(valuesOf(properties), prop).toEqual(properties.map(() => computed));
        update({ [prop]: undefined });
        expect(valuesOf(properties), `${prop} taken away`).toEqual(baseline);
      }
    },
    status: "holds",
  };
}

export const boxSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      id: "Box.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Box", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Box.root.others",
      says: "an attribute Box does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Box", { "data-given": "given", "aria-label": "label" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Box.root.id",
      says: 'id="spec-box" lands on the root',
      about: "every part",
      fixture: fixture("Box", { id: "spec-box" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-box");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Box.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: unbuilt("Box", { ref: (element: unknown) => (given = element) }, content),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies BoxEntry;
    })(),
    {
      id: "Box.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("Box", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Box.component.default",
      says: "with no component the root is a div",
      about: "prop component",
      fixture: fixture("Box", {}, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
      },
      status: "holds",
    },
    {
      id: "Box.component.element",
      says: 'component="a" renders the root as a link that keeps the href it is given',
      about: "prop component",
      fixture: unbuilt("Box", { component: "a", href: "#test-link" }, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("a");
        expect(root.getAttribute("href"), "href").toBe("#test-link");
      },
      status: "holds",
    },
    {
      id: "Box.component.function",
      says: "component given a function renders what it returns, given the attributes and class Box puts on its root",
      about: "prop component",
      fixture: unbuilt("Box", { component: articleRoot, "data-given": "given" }),
      assert: ({ container, classOf }) => {
        const article = container.querySelector("article");
        expect(article?.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(article?.classList.contains(classOf({ part: "root" })), "the part's class").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "Box.render-root.carries",
      says: "the root renderRoot returns carries the attributes, mod and style Box is given",
      about: "prop renderRoot",
      fixture: unbuilt(
        "Box",
        {
          renderRoot: linkRoot,
          mod: "test",
          "data-given": "given",
          style: { color: salmon },
        },
        content,
      ),
      assert: ({ root }) => {
        expect(root.localName, "renderRoot").toBe("a");
        expect(root.getAttribute("href"), "renderRoot's own href").toBe("#test-link");
        expect(root.getAttribute("data-given"), "a given attribute").toBe("given");
        expect(root.hasAttribute("data-test"), "mod").toBe(true);
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Box.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("Box", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Box.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: unbuilt(
        "Box",
        {
          style: [
            (theme: unknown) => ({
              color: olive,
              "border-top-color": theme === undefined ? "" : olive,
            }),
            (theme: unknown) => ({ "background-color": theme === undefined ? "" : salmon }),
            () => ({ color: salmon }),
          ],
        },
        content,
      ),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.borderTopColor, "the first function, given the theme").toBe(olive);
        expect(style.backgroundColor, "the second function, given the theme").toBe(salmon);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Box.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: fixture("Box", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ hiddenFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(true));
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(false),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Box.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below, for each of xs to xl",
      about: "prop visibleFrom",
      fixture: fixture("Box", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of Object.entries(breakpointPixels)) {
          update({ visibleFrom: name });
          await atWidth(width, () => expect(hidden(root), `${name} at ${width}px`).toBe(false));
          await atWidth(width - 1, () =>
            expect(hidden(root), `${name} below ${width}px`).toBe(true),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Box.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, lightHidden={false} and darkHidden show it",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Box", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(hidden(root), "lightHidden={false}").toBe(false);
        update({ lightHidden: undefined, darkHidden: true });
        expect(hidden(root), "darkHidden").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Box.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, darkHidden={false} and lightHidden show it",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Box", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(hidden(root), "darkHidden={false}").toBe(false);
        update({ darkHidden: undefined, lightHidden: true });
        expect(hidden(root), "lightHidden").toBe(false);
      },
      status: "holds",
    },
    ...stylePropGroups.map(([group, area, props]) => stylePropEntry(group, area, props)),
    {
      id: "Box.style-props.font-family-keywords",
      says: "ff given text, mono, monospace, heading or headings sets the theme's font family, monospace font family or headings font family",
      about: "every part",
      fixture: {
        ...fixture("Box", {}, content),
        provider: { props: { theme: themedFonts } },
      },
      assert: ({ root, update }) => {
        for (const [keyword, family] of fontFamilyKeywords) {
          update({ ff: keyword });
          expect(getComputedStyle(root).fontFamily, keyword).toBe(family);
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.border-theme-colour",
      says: 'bd draws the colour of a theme palette it names, as "2px solid brand.3", and takes a unitless width, as "2 solid", in pixels',
      about: "every part",
      fixture: {
        ...fixture("Box", {}, content),
        provider: { props: { theme: { colors: { brand: brandShades } } } },
      },
      assert: ({ root, update }) => {
        update({ bd: "2px solid brand.3" });
        expect(getComputedStyle(root).borderTopColor, "brand.3").toBe(olive);
        update({ bd: "2 solid" });
        expect(getComputedStyle(root).borderTopWidth, "a unitless width").toBe("2px");
      },
      status: "holds",
    },
    {
      id: "Box.style-props.not-attributes",
      says: "style props, the logical mis, mie, pis and pie among them, set their properties and land on the root as no attribute, while an attribute Box does not read does",
      about: "every part",
      fixture: unbuilt(
        "Box",
        { mt: 10, mb: 15, pt: 10, pb: 15, mis: 10, mie: 15, pis: 20, pie: 25, "data-first": "1" },
        content,
      ),
      assert: ({ root }) => {
        const properties = ["margin-top", "margin-bottom", "padding-top", "padding-bottom"];
        const logical = ["margin-left", "margin-right", "padding-left", "padding-right"];
        expect(
          properties.map((property) => computed(root, property)),
          "mt, mb, pt, pb",
        ).toEqual(["10px", "15px", "10px", "15px"]);
        expect(
          logical.map((property) => computed(root, property)),
          "mis, mie, pis, pie",
        ).toEqual(["10px", "15px", "20px", "25px"]);
        const names = ["mt", "mb", "pt", "pb", "mis", "mie", "pis", "pie"];
        expect(
          root.getAttributeNames().filter((name) => names.includes(name)),
          "attributes",
        ).toEqual([]);
        expect(root.getAttribute("data-first"), "data-first").toBe("1");
      },
      status: "holds",
    },
    {
      id: "Box.style-props.plain-values",
      says: 'a style prop given a number, a number written as a string or null sets one value at every width: p={1} and p="1" pad by 1px, and null sets nothing, as the prop left out',
      about: "every part",
      fixture: fixture("Box", {}, content),
      assert: async ({ root, update, atWidth }) => {
        const baseline = computed(root, "padding-top");
        for (const p of [1, "1"]) {
          update({ p });
          for (const width of [breakpointPixels.xs - 1, breakpointPixels.xl]) {
            await atWidth(width, () =>
              expect(computed(root, "padding-top"), `p=${JSON.stringify(p)} at ${width}px`).toBe(
                "1px",
              ),
            );
          }
        }
        for (const prop of ["p", "fz", "bdrs", "bd"]) update({ [prop]: null });
        expect(computed(root, "padding-top"), "p={null}").toBe(baseline);
      },
      status: "holds",
    },
    {
      id: "Box.style-props.base-only",
      says: "a style prop given only a base value, as p={{ base: 4 }}, sets it at every width, as p={4} does",
      about: "every part",
      fixture: fixture("Box", { p: { base: 4 } }, content),
      assert: async ({ root, atWidth }) => {
        for (const width of [breakpointPixels.xs - 1, breakpointPixels.md, breakpointPixels.xl]) {
          await atWidth(width, () =>
            expect(computed(root, "padding-top"), `at ${width}px`).toBe("4px"),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.no-base",
      says: "a style prop given values per breakpoint and no base, as p={{ xs: 2, sm: 3 }}, sets nothing below its first breakpoint and each value from its breakpoint up",
      about: "every part",
      fixture: fixture("Box", {}, content),
      assert: async ({ root, update, atWidth }) => {
        const baseline = computed(root, "padding-top");
        update({ p: { xs: 2, sm: 3 } });
        const padding = () => computed(root, "padding-top");
        await atWidth(breakpointPixels.xs - 1, () => expect(padding(), "below xs").toBe(baseline));
        await atWidth(breakpointPixels.xs, () => expect(padding(), "xs").toBe("2px"));
        await atWidth(breakpointPixels.sm, () => expect(padding(), "sm").toBe("3px"));
      },
      status: "holds",
    },
    {
      id: "Box.style-props.many-breakpoints",
      says: "p, mx, c and opacity given a base and values at xs and md, beside mt given one value, take the base below xs, the xs value from xs and the md value from md, while mt keeps its value",
      about: "every part",
      fixture: {
        ...fixture(
          "Box",
          {
            p: { base: "1.5rem", xs: "2rem", md: "3rem" },
            mx: { base: 32, xs: 64, md: 128 },
            c: { base: "brand.5", xs: "brand.6", md: "brand.7" },
            opacity: { base: 0.65, xs: 0.85, md: 1 },
            mt: 7,
          },
          content,
        ),
        provider: { props: { theme: withBrand } },
      },
      assert: async ({ root, atWidth }) => {
        const read = () =>
          ["padding-top", "margin-left", "color", "opacity", "margin-top"].map((property) =>
            computed(root, property),
          );
        await atWidth(breakpointPixels.xs - 1, () =>
          expect(read(), "base").toEqual(["24px", "32px", brandShade[5], "0.65", "7px"]),
        );
        await atWidth(breakpointPixels.xs, () =>
          expect(read(), "xs").toEqual(["32px", "64px", brandShade[6], "0.85", "7px"]),
        );
        await atWidth(breakpointPixels.md, () =>
          expect(read(), "md").toEqual(["48px", "128px", brandShade[7], "1", "7px"]),
        );
      },
      status: "holds",
    },
    {
      id: "Box.style-props.breakpoint-order",
      says: "a style prop's values per breakpoint apply from the smallest breakpoint up whatever order its keys are written in, as p={{ xl: 4, base: 1, sm: 3, xs: 2 }}",
      about: "every part",
      fixture: fixture("Box", { p: { xl: 4, base: 1, sm: 3, xs: 2 } }, content),
      assert: async ({ root, atWidth }) => {
        const { xs, sm, xl } = breakpointPixels;
        for (const [width, expected] of [
          [xs - 1, "1px"],
          [xs, "2px"],
          [sm, "3px"],
          [xl - 1, "3px"],
          [xl, "4px"],
        ] as const) {
          await atWidth(width, () =>
            expect(computed(root, "padding-top"), `at ${width}px`).toBe(expected),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.border-values",
      says: "bd given a width alone sets the border's width, a width and a style both, and a width, a style and a colour all three, the colour a palette, a palette's shade or a CSS colour, its spaces kept, and runs of spaces read as one",
      about: "every part",
      fixture: { ...fixture("Box", {}, content), provider: { props: { theme: withBrand } } },
      assert: ({ root, update }) => {
        const border = () =>
          ["border-top-width", "border-top-style", "border-top-color"].map((property) =>
            computed(root, property),
          );
        update({ bd: 1, style: { "border-style": "solid" } });
        expect(computed(root, "border-top-width"), "bd={1}").toBe("1px");
        update({ bd: "1rem" });
        expect(computed(root, "border-top-width"), 'bd="1rem"').toBe("16px");
        update({ style: undefined, bd: "3px dashed" });
        expect(border(), "3px dashed").toEqual(["3px", "dashed", computed(root, "color")]);
        for (const [bd, expected] of [
          ["1px solid brand", ["1px", "solid", brandShade[6]]],
          ["1rem solid brand.3", ["16px", "solid", brandShade[3]]],
          ["1rem solid #000", ["16px", "solid", "rgb(0, 0, 0)"]],
          ["1rem solid rgba(0, 0, 0, .12)", ["16px", "solid", "rgba(0, 0, 0, 0.12)"]],
          ["1px     solid    brand   ", ["1px", "solid", brandShade[6]]],
        ] as const) {
          update({ bd });
          expect(border(), bd).toEqual(expected);
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.theme-colours",
      says: "bg and c given a palette take its shade at the theme's primaryShade, as red the same as red.6, a palette's shade that shade, white and black the theme's, dimmed the same as the muted colour, bright black in the light scheme, and a CSS colour stays as given",
      about: "every part",
      fixture: {
        ...fixture("Box", {}, content),
        provider: {
          props: { defaultColorScheme: "light", theme: { ...withBrand, ...themedBlackAndWhite } },
        },
      },
      assert: ({ root, update }) => {
        const colours = (c: string) => {
          update({ c, bg: c });
          return [computed(root, "color"), computed(root, "background-color")];
        };
        expect(colours("red"), "red").toEqual(colours("red.6"));
        expect(colours("red.5"), "red.5").not.toEqual(colours("red.6"));
        expect(colours("dimmed"), "dimmed").toEqual(colours("muted"));
        for (const [c, expected] of [
          ["#FEFEFE", "rgb(254, 254, 254)"],
          ["white", themedBlackAndWhite.white],
          ["black", themedBlackAndWhite.black],
          ["bright", themedBlackAndWhite.black],
          ["brand", brandShade[6]],
          ["brand.3", brandShade[3]],
        ] as const) {
          expect(colours(c), c).toEqual([expected, expected]);
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.colours-per-scheme",
      says: "in the dark scheme bg given a palette takes its shade at the theme's dark primaryShade, and c given bright is white",
      about: "every part",
      fixture: {
        ...fixture("Box", {}, content),
        provider: {
          props: {
            defaultColorScheme: "dark",
            theme: { primaryShade: { light: 6, dark: 3 }, ...withBrand, ...themedBlackAndWhite },
          },
        },
      },
      assert: ({ root, update }) => {
        update({ bg: "brand", c: "bright" });
        expect(computed(root, "background-color"), "bg=brand").toBe(brandShade[3]);
        expect(computed(root, "color"), "c=bright").toBe(themedBlackAndWhite.white);
      },
      status: "holds",
    },
    {
      id: "Box.style-props.font-sizes",
      says: "fz given a key of the font size scale takes the theme's size for it, a number pixels, a length in pixels its size written in rem, and a length in em as given",
      about: "every part",
      fixture: { ...fixture("Box", {}, content), provider: { props: { theme: themedScales } } },
      assert: ({ root, update }) => {
        const cases = [
          ...scaleKeys.map((key) => [key, themedScales.fontSizes[key]] as const),
          [12, "12px"],
          [32, "32px"],
          ["12px", "12px"],
          ["1em", probed(root, "font-size", "1em")],
        ] as const;
        expect(valuesAfterUpdates(root, update, "fz", "font-size", cases)).toEqual(
          expectedOf(cases),
        );
      },
      status: "holds",
    },
    {
      id: "Box.style-props.heading-sizes",
      says: "fz and lh given h1 to h6 take the theme's font size and line height of that heading",
      about: "every part",
      fixture: { ...fixture("Box", {}, content), provider: { props: { theme: themedScales } } },
      assert: ({ root, update }) => {
        for (const [prop, property, sizes] of [
          ["fz", "font-size", themedScales.fontSizes],
          ["lh", "line-height", themedScales.lineHeights],
        ] as const) {
          const cases = headingKeys.map((key) => [key, sizes[key]] as const);
          update({ fz: undefined, lh: undefined });
          expect(valuesAfterUpdates(root, update, prop, property, cases), prop).toEqual(
            expectedOf(cases),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.line-heights",
      says: "lh given a key of the line height scale takes the theme's line height for it, a number stays a factor of the font size, and a length stays as given",
      about: "every part",
      fixture: {
        ...fixture("Box", { fz: 20 }, content),
        provider: { props: { theme: themedScales } },
      },
      assert: ({ root, update }) => {
        const cases = [
          ...scaleKeys.map((key) => [key, themedScales.lineHeights[key]] as const),
          [1.5, "30px"],
          [2, "40px"],
          ["12px", "12px"],
          ["1em", "20px"],
        ] as const;
        expect(valuesAfterUpdates(root, update, "lh", "line-height", cases)).toEqual(
          expectedOf(cases),
        );
      },
      status: "holds",
    },
    {
      id: "Box.style-props.radii",
      says: "bdrs given a key of the radius scale takes the theme's radius for it, a number pixels, a length in pixels its size written in rem, and a length in em as given",
      about: "every part",
      fixture: { ...fixture("Box", {}, content), provider: { props: { theme: themedScales } } },
      assert: ({ root, update }) => {
        const cases = [
          ...scaleKeys.map((key) => [key, themedScales.radius[key]] as const),
          [12, "12px"],
          [32, "32px"],
          ["12px", "12px"],
          ["1em", probed(root, "border-top-left-radius", "1em")],
        ] as const;
        expect(valuesAfterUpdates(root, update, "bdrs", "border-top-left-radius", cases)).toEqual(
          expectedOf(cases),
        );
      },
      status: "holds",
    },
    {
      id: "Box.style-props.size-values",
      says: "top and lts given a number take pixels, a negative and a fraction included, top={0} is 0px, and a length stays as given",
      about: "every part",
      fixture: fixture("Box", {}, content),
      assert: ({ root, update }) => {
        const cases = [
          [10, "10px"],
          [-10, "-10px"],
          [1.5, "1.5px"],
          [0, "0px"],
          ["10px", "10px"],
          ["-10px", "-10px"],
        ] as const;
        for (const [prop, property] of [
          ["top", "top"],
          ["lts", "letter-spacing"],
        ] as const) {
          const shown = prop === "lts" ? cases.filter(([given]) => given !== 0) : cases;
          expect(valuesAfterUpdates(root, update, prop, property, shown), prop).toEqual(
            expectedOf(shown),
          );
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.spacing-values",
      says: "m given a number takes pixels, a negative and a fraction included, a key of the spacing scale the theme's spacing for it, a length in pixels its size written in rem, a length in another unit as given, and an empty string nothing",
      about: "every part",
      fixture: { ...fixture("Box", {}, content), provider: { props: { theme: themedScales } } },
      assert: ({ root, update }) => {
        const baseline = computed(root, "margin-top");
        const cases = [
          [10, "10px"],
          [-10, "-10px"],
          [1.5, "1.5px"],
          [0, "0px"],
          ...scaleKeys.map((key) => [key, themedScales.spacing[key]] as const),
          ["10px", "10px"],
          ["-10px", "-10px"],
          ["1rem", "16px"],
          [" 10px", "10px"],
          ["", baseline],
        ] as const;
        expect(valuesAfterUpdates(root, update, "m", "margin-top", cases)).toEqual(
          expectedOf(cases),
        );
      },
      status: "holds",
    },
    {
      id: "Box.style-props.negative-spacing",
      says: 'a spacing prop given a key of the spacing scale after a minus, as m="-md", takes the theme\'s spacing for the key negated',
      about: "every part",
      fixture: { ...fixture("Box", {}, content), provider: { props: { theme: themedScales } } },
      assert: ({ root, update }) => {
        for (const key of scaleKeys) {
          update({ m: `-${key}` });
          expect(computed(root, "margin-top"), `-${key}`).toBe(`-${themedScales.spacing[key]}`);
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.length-in-rem",
      says: 'under a root font size of 20px, a spacing, radius or font size prop and bd\'s width given pixels or a unitless number follow it, as m="10px" margins by 12.5px, while lts and top keep their pixels',
      about: "every part",
      fixture: fixture("Box", {}, content),
      assert: ({ root, update }) => {
        const html = document.documentElement;
        const before = html.style.fontSize;
        html.style.fontSize = "20px";
        try {
          update({
            m: "10px",
            w: "100",
            bdrs: "12px",
            fz: "12px",
            bd: "4 solid",
            lts: "10px",
            top: "10px",
          });
          expect(
            [
              "margin-top",
              "width",
              "border-top-left-radius",
              "font-size",
              "border-top-width",
              "letter-spacing",
              "top",
            ].map((property) => computed(root, property)),
          ).toEqual(["12.5px", "125px", "15px", "15px", "5px", "10px", "10px"]);
        } finally {
          html.style.fontSize = before;
        }
      },
      status: "holds",
    },
    {
      id: "Box.style-props.responsive",
      says: "a style prop given a value per breakpoint sets its base below the first breakpoint and each value from its breakpoint up, and adds no style element to the document",
      about: "every part",
      fixture: fixture("Box", {}, content),
      assert: async ({ root, update, atWidth }) => {
        const { md } = breakpointPixels;
        const styleElements = () => document.querySelectorAll("style").length;
        const before = styleElements();
        update({ p: { base: 4, md: 12 } });
        expect(styleElements(), "style elements").toBe(before);
        const padding = () => getComputedStyle(root).paddingTop;
        await atWidth(md - 1, () => expect(padding(), "base").toBe("4px"));
        await atWidth(md, () => expect(padding(), "md").toBe("12px"));
      },
      status: "holds",
    },
    {
      id: "Box.variant.none",
      says: "with no variant the root has no data-variant",
      about: "prop variant",
      fixture: fixture("Box", {}, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-variant"), "data-variant").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Box.variant.empty",
      says: 'variant="" writes data-variant="" on the root',
      about: "prop variant",
      fixture: fixture("Box", { variant: "" }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-variant"), "data-variant").toBe("");
      },
      status: "holds",
    },
    {
      id: "Box.size.number",
      says: 'size="xs" writes data-size="xs", and size={5} writes none',
      about: "prop size",
      fixture: fixture("Box", { size: "xs" }, content),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-size"), "data-size").toBe("xs");
        update({ size: 5 });
        expect(root.hasAttribute("data-size"), "data-size for a number").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Box.mod.string",
      says: 'mod="test" writes data-test on the root',
      about: "prop mod",
      fixture: fixture("Box", { mod: "test" }, content),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Box.mod.record",
      says: "mod given a record writes each key that has a value as a data attribute, prefixing data- and writing camelCase as kebab-case",
      about: "prop mod",
      fixture: fixture("Box", { mod: { "data-a": "x", camelCase: "v", off: false } }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-a"), "data-a").toBe("x");
        expect(root.getAttribute("data-camel-case"), "camelCase").toBe("v");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Box.mod.nested",
      says: "mod writes a record's values, keeps a value a later falsy entry repeats, and drops a null, however deep the arrays nest",
      about: "prop mod",
      fixture: fixture("Box", { mod: { "data-test": "test" } }, content),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-test"), "mod's record").toBe("test");
        update({
          mod: [
            "test",
            { "data-test-2": "test-2" },
            [[[[[[{ "data-test-2": false, "data-test-3": null }]]]]]],
          ],
        });
        expect(root.hasAttribute("data-test"), "mod's string").toBe(true);
        expect(root.getAttribute("data-test-2"), "mod's falsy repeat").toBe("test-2");
        expect(root.hasAttribute("data-test-3"), "mod's null").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Box.mod.attribute-name",
      says: 'mod given ["active selected", { kept: "y" }] renders, writes data-kept and nothing for the key that is not an attribute name',
      about: "prop mod",
      fixture: fixture("Box", { mod: ["active selected", { kept: "y" }] }, content),
      assert: ({ root }) => {
        expect(root.getAttribute("data-kept"), "mod's attribute name").toBe("y");
      },
      status: "holds",
    },
  ],
};
