import { expect } from "vite-plus/test";
import { fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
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

const breakpointPixels = [
  ["xs", 576],
  ["sm", 768],
  ["md", 992],
  ["lg", 1200],
  ["xl", 1408],
] as const;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

type StyleProp = readonly [
  prop: string,
  value: string | number,
  property: string,
  computed: string,
];

const stylePropGroups: readonly (readonly [
  group: string,
  area: string,
  props: readonly StyleProp[],
])[] = [
  [
    "margin",
    "margins",
    [
      ["m", 7, "margin-top", "7px"],
      ["mx", 7, "margin-left", "7px"],
      ["my", 7, "margin-bottom", "7px"],
      ["mt", 7, "margin-top", "7px"],
      ["mb", 7, "margin-bottom", "7px"],
      ["ml", 7, "margin-left", "7px"],
      ["mr", 7, "margin-right", "7px"],
      ["ms", 7, "margin-left", "7px"],
      ["me", 7, "margin-right", "7px"],
      ["mis", 7, "margin-left", "7px"],
      ["mie", 7, "margin-right", "7px"],
    ],
  ],
  [
    "padding",
    "paddings",
    [
      ["p", 7, "padding-top", "7px"],
      ["px", 7, "padding-left", "7px"],
      ["py", 7, "padding-bottom", "7px"],
      ["pt", 7, "padding-top", "7px"],
      ["pb", 7, "padding-bottom", "7px"],
      ["pl", 7, "padding-left", "7px"],
      ["pr", 7, "padding-right", "7px"],
      ["ps", 7, "padding-left", "7px"],
      ["pe", 7, "padding-right", "7px"],
      ["pis", 7, "padding-left", "7px"],
      ["pie", 7, "padding-right", "7px"],
    ],
  ],
  [
    "colour and opacity",
    "colors",
    [
      ["c", salmon, "color", salmon],
      ["bg", olive, "background-color", olive],
      ["opacity", 0.5, "opacity", "0.5"],
    ],
  ],
  [
    "font and text",
    "fonts",
    [
      ["ff", "monospace", "font-family", "monospace"],
      ["fz", 7, "font-size", "7px"],
      ["fw", 700, "font-weight", "700"],
      ["lts", 7, "letter-spacing", "7px"],
      ["ta", "center", "text-align", "center"],
      ["lh", "20px", "line-height", "20px"],
      ["fs", "italic", "font-style", "italic"],
      ["tt", "uppercase", "text-transform", "uppercase"],
      ["td", "underline", "text-decoration-line", "underline"],
    ],
  ],
  [
    "size",
    "sizes",
    [
      ["w", 7, "width", "7px"],
      ["miw", 7, "min-width", "7px"],
      ["maw", 7, "max-width", "7px"],
      ["h", 7, "height", "7px"],
      ["mih", 7, "min-height", "7px"],
      ["mah", 7, "max-height", "7px"],
    ],
  ],
  [
    "border and background",
    "borders-and-background",
    [
      ["bd", `1px solid ${salmon}`, "border-top-width", "1px"],
      ["bdrs", 7, "border-top-left-radius", "7px"],
      ["bgsz", "10px 20px", "background-size", "10px 20px"],
      ["bgp", "10px 20px", "background-position", "10px 20px"],
      ["bgr", "no-repeat", "background-repeat", "no-repeat"],
      ["bga", "fixed", "background-attachment", "fixed"],
    ],
  ],
  [
    "position and display",
    "position",
    [
      ["pos", "relative", "position", "relative"],
      ["top", 7, "top", "7px"],
      ["left", 7, "left", "7px"],
      ["bottom", 7, "bottom", "7px"],
      ["right", 7, "right", "7px"],
      ["inset", 7, "top", "7px"],
      ["display", "flex", "display", "flex"],
      ["flex", "1 1 7px", "flex-basis", "7px"],
    ],
  ],
];

function stylePropEntry(group: string, area: string, props: readonly StyleProp[]): BoxEntry {
  return {
    id: `Box.style-props.${area}`,
    says: `the style props of ${group}, ${props.map(([prop]) => prop).join(", ")}, each set its property on the root`,
    about: "every part",
    fixture: unbuilt("Box", {}, content),
    assert: ({ root, update }) => {
      for (const [prop, value, property, computed] of props) {
        update({ [prop]: value });
        expect(getComputedStyle(root).getPropertyValue(property), prop).toBe(computed);
        update({ [prop]: undefined });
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
      fixture: unbuilt("Box", { id: "spec-box" }, content),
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
      fixture: unbuilt("Box", {}, content),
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
            (theme: unknown) => ({ color: theme === undefined ? "" : olive }),
            (theme: unknown) => ({ "background-color": theme === undefined ? "" : salmon }),
            () => ({ color: salmon }),
          ],
        },
        content,
      ),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.backgroundColor, "a function given the theme").toBe(salmon);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Box.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below, for each of xs to xl",
      about: "prop hiddenFrom",
      fixture: unbuilt("Box", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of breakpointPixels) {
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
      fixture: unbuilt("Box", {}, content),
      assert: async ({ root, update, atWidth }) => {
        for (const [name, width] of breakpointPixels) {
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
        ...unbuilt("Box", { lightHidden: true }, content),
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
        ...unbuilt("Box", { darkHidden: true }, content),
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
      id: "Box.style-props.responsive",
      says: "a style prop given a value per breakpoint sets its base below the first breakpoint and each value from its breakpoint up, with no style element of its own",
      about: "every part",
      fixture: unbuilt("Box", { p: { base: 4, md: 12 } }, content),
      assert: async ({ root, container, atWidth }) => {
        const md = 992;
        const padding = () => getComputedStyle(root).paddingTop;
        await atWidth(md - 1, () => expect(padding(), "base").toBe("4px"));
        await atWidth(md, () => expect(padding(), "md").toBe("12px"));
        expect(container.querySelectorAll("style").length, "style elements").toBe(0);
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
