import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import { sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["size", "color", "type", "loaders", "children"],
  parts: ["root"],
  variables: ["--loader-size", "--loader-color"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type LoaderEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;

const breakpointPixels = { md: 992 } as const;

const palettes = [
  "blue",
  "cyan",
  "dark",
  "grape",
  "gray",
  "green",
  "indigo",
  "lime",
  "orange",
  "pink",
  "red",
  "teal",
  "violet",
  "yellow",
] as const;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

function drawing(root: HTMLElement): SVGElement {
  const svg = root.querySelector("svg");
  if (svg === null) throw new Error("the Loader draws no built-in shape");
  return svg;
}

const moves = (element: Element) => computed(element, "animation-name") !== "none";

function customRoot(given: Record<string, unknown>): HTMLElement {
  const root = document.createElement("em");
  root.textContent = "Custom spinner";
  for (const name of ["role", "aria-label", "data-type"]) {
    root.setAttribute(name, String(given[name]));
  }
  root.className = [given["class"]].flat(Infinity).filter(Boolean).join(" ");
  return root;
}

function shapeOf(root: HTMLElement): string {
  const svg = drawing(root);
  if (svg.querySelectorAll("rect").length === 3) return "bars";
  if (svg.querySelectorAll("circle").length === 3) return "dots";
  return svg.querySelector("path") === null ? "none" : "oval";
}

function paintOf(root: HTMLElement): string {
  const [first] = drawing(root).children;
  if (first === undefined) throw new Error("the drawing has no shape");
  const { fill, stroke } = getComputedStyle(first);
  return stroke === "none" ? fill : stroke;
}

function drawnAt(root: HTMLElement) {
  const at = (element: Element) => `${computed(element, "width")} ${computed(element, "height")}`;
  return { root: at(root), drawing: at(drawing(root)) };
}

type StyleProp = readonly [
  prop: string,
  value: string | number,
  property: string,
  computed: string,
];

const stylePropGroups: readonly (readonly [area: string, props: readonly StyleProp[]])[] = [
  [
    "margins",
    [
      ["m", 1, "margin-top", "1px"],
      ["mx", 2, "margin-left", "2px"],
      ["my", 3, "margin-bottom", "3px"],
      ["mt", 4, "margin-top", "4px"],
      ["mb", 5, "margin-bottom", "5px"],
      ["mr", 6, "margin-right", "6px"],
      ["ml", 7, "margin-left", "7px"],
      ["ms", 8, "margin-left", "8px"],
      ["me", 9, "margin-right", "9px"],
      ["mis", 10, "margin-left", "10px"],
      ["mie", 11, "margin-right", "11px"],
    ],
  ],
  [
    "paddings",
    [
      ["p", 1, "padding-top", "1px"],
      ["px", 2, "padding-left", "2px"],
      ["py", 3, "padding-bottom", "3px"],
      ["pt", 4, "padding-top", "4px"],
      ["pb", 5, "padding-bottom", "5px"],
      ["pr", 6, "padding-right", "6px"],
      ["pl", 7, "padding-left", "7px"],
      ["ps", 8, "padding-left", "8px"],
      ["pe", 9, "padding-right", "9px"],
      ["pis", 10, "padding-left", "10px"],
      ["pie", 11, "padding-right", "11px"],
    ],
  ],
  [
    "colors",
    [
      ["c", salmon, "color", salmon],
      ["bg", olive, "background-color", olive],
      ["opacity", 0.5, "opacity", "0.5"],
    ],
  ],
  [
    "fonts",
    [
      ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
      ["fz", 13, "font-size", "13px"],
      ["fw", 700, "font-weight", "700"],
      ["lts", 3, "letter-spacing", "3px"],
      ["ta", "center", "text-align", "center"],
      ["lh", "21px", "line-height", "21px"],
      ["fs", "italic", "font-style", "italic"],
      ["tt", "uppercase", "text-transform", "uppercase"],
      ["td", "underline", "text-decoration-line", "underline"],
    ],
  ],
  [
    "sizes",
    [
      ["w", 11, "width", "11px"],
      ["miw", 12, "min-width", "12px"],
      ["maw", 13, "max-width", "13px"],
      ["h", 14, "height", "14px"],
      ["mih", 15, "min-height", "15px"],
      ["mah", 16, "max-height", "16px"],
    ],
  ],
  [
    "borders-and-background",
    [
      ["bd", `2px solid ${salmon}`, "border-top-width", "2px"],
      ["bdrs", 7, "border-top-left-radius", "7px"],
      ["bgsz", "10px 20px", "background-size", "10px 20px"],
      ["bgp", "30px 40px", "background-position", "30px 40px"],
      ["bgr", "no-repeat", "background-repeat", "no-repeat"],
      ["bga", "fixed", "background-attachment", "fixed"],
    ],
  ],
  [
    "position",
    [
      ["pos", "relative", "position", "relative"],
      ["top", 1, "top", "1px"],
      ["left", 2, "left", "2px"],
      ["bottom", 3, "bottom", "3px"],
      ["right", 4, "right", "4px"],
      ["inset", 5, "top", "5px"],
      ["display", "flex", "display", "flex"],
      ["flex", "1 1 7px", "flex-basis", "7px"],
    ],
  ],
];

function stylePropEntry(area: string, props: readonly StyleProp[]): LoaderEntry {
  return {
    id: `Loader.style-props.${area}`,
    says: `the style props ${props.map(([prop]) => prop).join(", ")} each set their property on the root, which takes back its value when the prop is taken away`,
    about: "every part",
    fixture: unbuilt("Loader", {}),
    assert: ({ root, update }) => {
      for (const [prop, value, property, computed] of props) {
        const baseline = getComputedStyle(root).getPropertyValue(property);
        update({ [prop]: value });
        expect(getComputedStyle(root).getPropertyValue(property), prop).toBe(computed);
        update({ [prop]: undefined });
        expect(getComputedStyle(root).getPropertyValue(property), `${prop} taken away`).toBe(
          baseline,
        );
      }
    },
    status: "holds",
  };
}

const shared = sharedSuite({
  component: "Loader",
  reference,
  fixture: (props) => unbuilt("Loader", props),
  statuses: {
    parts: "holds",
    mod: "holds",
    "mod over the component's data attributes": "holds",
    variant: "holds",
    size: "holds",
    attributes: "holds",
    vars: "holds",
    "classes as a function": "holds",
    "styles as a function": "holds",
    "style as a list": "holds",
    "style as a function": "holds",
    "static classes": "foundations 19",
    "static varsResolver": "foundations 20",
    "extend and withProps": "holds",
    "theme defaults": "holds",
    "theme classes": "holds",
    "theme styles": "holds",
  },
});

export const loaderSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...shared,
    {
      id: "Loader.root.class",
      says: "class lands on the root beside the class of its part",
      about: "every part",
      fixture: unbuilt("Loader", { class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Loader.root.others",
      says: "an attribute Loader does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Loader", { "data-given": "given", "aria-label": "label" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Loader.root.id",
      says: 'id="spec-loader" lands on the root',
      about: "every part",
      fixture: unbuilt("Loader", { id: "spec-loader" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-loader");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Loader.root.ref",
        says: "ref receives the root element, a span with a built-in loader",
        about: "every part",
        fixture: unbuilt("Loader", { ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(root.localName, "the root").toBe("span");
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies LoaderEntry;
    })(),
    (() => {
      let given: unknown;
      return {
        id: "Loader.children.root",
        says: "with children the root is a div as wide as its container, which ref receives, keeps the role and the name, carries no data-size and no data-variant, and holds nothing that moves",
        about: "prop children",
        fixture: unbuilt(
          "Loader",
          { size: "xs", variant: "spec", ref: (element: unknown) => (given = element) },
          "Wait",
        ),
        assert: ({ root }) => {
          expect(root.localName, "the root").toBe("div");
          expect(given, "the element ref receives").toBe(root);
          expect(root.getAttribute("role"), "role").toBe("status");
          expect(root.getAttribute("aria-label"), "aria-label").toBe("Loading");
          expect(root.hasAttribute("data-size"), "data-size").toBe(false);
          expect(root.hasAttribute("data-variant"), "data-variant").toBe(false);
          expect(root.getAnimations({ subtree: true }), "animations").toEqual([]);
          expect(root.getBoundingClientRect().width, "the root's width").toBe(
            root.parentElement?.getBoundingClientRect().width,
          );
        },
        status: "holds",
        decision: "Q448",
      } satisfies LoaderEntry;
    })(),
    {
      id: "Loader.style.object",
      says: "style given an object puts its declarations on the root",
      about: "every part",
      fixture: unbuilt("Loader", { style: { color: salmon } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Loader.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "every part",
      fixture: unbuilt("Loader", {
        style: [
          (theme: unknown) => ({
            color: olive,
            "border-top-color": theme === undefined ? "" : olive,
          }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.borderTopColor, "the first function, given the theme").toBe(olive);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Loader.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below",
      about: "every part",
      fixture: unbuilt("Loader", { hiddenFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), "at md").toBe(true));
        await atWidth(md - 1, () => expect(hidden(root), "below md").toBe(false));
      },
      status: "holds",
    },
    {
      id: "Loader.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below",
      about: "every part",
      fixture: unbuilt("Loader", { visibleFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), "at md").toBe(false));
        await atWidth(md - 1, () => expect(hidden(root), "below md").toBe(true));
      },
      status: "holds",
    },
    {
      id: "Loader.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root and darkHidden does not",
      about: "every part",
      fixture: {
        ...unbuilt("Loader", { lightHidden: true }),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: undefined, darkHidden: true });
        expect(hidden(root), "darkHidden").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Loader.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root and lightHidden does not",
      about: "every part",
      fixture: {
        ...unbuilt("Loader", { darkHidden: true }),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: undefined, lightHidden: true });
        expect(hidden(root), "lightHidden").toBe(false);
      },
      status: "holds",
    },
    ...stylePropGroups.map(([area, props]) => stylePropEntry(area, props)),
    {
      id: "Loader.mod.string",
      says: 'mod="test" writes data-test on the root',
      about: "every part",
      fixture: unbuilt("Loader", { mod: "test" }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Loader.mod.record",
      says: "mod given a record writes each key that has a value as a data attribute, prefixing data-",
      about: "every part",
      fixture: unbuilt("Loader", { mod: { "data-a": "x", b: "y", off: false } }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-a"), "data-a").toBe("x");
        expect(root.getAttribute("data-b"), "b").toBe("y");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Loader.mod.nested",
      says: "mod given a list with a record inside nested lists writes the record's values",
      about: "every part",
      fixture: unbuilt("Loader", { mod: ["test", [[{ "data-test-2": "test-2" }]]] }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "mod's string").toBe(true);
        expect(root.getAttribute("data-test-2"), "mod's nested record").toBe("test-2");
      },
      status: "holds",
    },
    {
      id: "Loader.styles-api.objects",
      says: "classes, styles and attributes given as objects and vars given as a function reach the root",
      about: "every part",
      fixture: unbuilt("Loader", {
        classes: { root: "spec-classes" },
        styles: { root: { color: salmon } },
        vars: () => ({ root: { "--spec-vars": "1px" } }),
        attributes: { root: { "data-from-attributes": "a" } },
      }),
      assert: ({ root }) => {
        expect(root.classList.contains("spec-classes"), "classes").toBe(true);
        expect(getComputedStyle(root).color, "styles").toBe(salmon);
        expect(getComputedStyle(root).getPropertyValue("--spec-vars"), "vars").toBe("1px");
        expect(root.getAttribute("data-from-attributes"), "attributes").toBe("a");
      },
      status: "holds",
    },
    {
      id: "Loader.theme.classes-function",
      says: "a theme's classes for Loader given a function of the theme and the props reach the root",
      about: "every part",
      fixture: {
        ...unbuilt("Loader", { "data-test": "spec" }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Loader: {
                  classes: (theme: unknown, props: Record<string, unknown>) => ({
                    root: theme === undefined ? "" : `from-the-theme-${String(props["data-test"])}`,
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.classList.contains("from-the-theme-spec"), "the theme's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Loader.theme.styles-function",
      says: "a theme's styles for Loader given a function of the theme and the props reach the root",
      about: "every part",
      fixture: {
        ...unbuilt("Loader", { "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Loader: {
                  styles: (theme: unknown, props: Record<string, unknown>) => ({
                    root: {
                      "outline-color": theme === undefined ? "" : String(props["data-test"]),
                    },
                  }),
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "the theme's styles").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Loader.a11y.status",
      says: 'a lone Loader is a span with role="status" named "Loading", whose drawing is hidden from assistive technology',
      about: "every part",
      fixture: fixture("Loader", {}),
      assert: ({ root }) => {
        expect(root.localName, "root tag").toBe("span");
        expect(root.getAttribute("role"), "role").toBe("status");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("Loading");
        expect(drawing(root).getAttribute("aria-hidden"), "svg hidden").toBe("true");
      },
      status: "holds",
    },
    {
      id: "Loader.a11y.named-and-hidden",
      says: "aria-label replaces the default name, and aria-hidden={true} takes the role and the name away",
      about: "every part",
      fixture: fixture("Loader", { "aria-label": "Saving" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("role"), "role with custom label").toBe("status");
        expect(root.getAttribute("aria-label"), "custom aria-label").toBe("Saving");
        update({ "aria-hidden": true, "aria-label": undefined });
        expect(root.getAttribute("aria-hidden"), "aria-hidden").toBe("true");
        expect(root.hasAttribute("role"), "no role when hidden").toBe(false);
        expect(root.hasAttribute("aria-label"), "no aria-label when hidden").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Loader.type.default",
      says: "a Loader with no type draws the oval",
      about: "prop type",
      fixture: fixture("Loader", {}),
      assert: ({ root }) => {
        expect(shapeOf(root), "shape").toBe("oval");
        expect(root.getAttribute("data-type"), "data-type").toBe("oval");
      },
      status: "holds",
    },
    {
      id: "Loader.type.built-in",
      says: 'type="bars" draws three bars, type="dots" three dots and type="oval" the oval, and data-type names it',
      about: "prop type",
      fixture: fixture("Loader", { type: "bars" }),
      assert: ({ root, update }) => {
        for (const type of ["bars", "dots", "oval"]) {
          update({ type });
          expect(shapeOf(root), `${type} shape`).toBe(type);
          expect(root.getAttribute("data-type"), `${type} data-type`).toBe(type);
        }
      },
      status: "holds",
    },
    {
      id: "Loader.type.motion",
      says: "the oval turns as a whole and the bars and the dots each move, while the root stands still",
      about: "prop type",
      fixture: fixture("Loader", { type: "oval" }),
      assert: ({ root, update }) => {
        expect(moves(drawing(root)), "the oval").toBe(true);
        for (const type of ["bars", "dots", "oval"]) {
          update({ type });
          expect(moves(root), `the root of the ${type}`).toBe(false);
          const pieces = [drawing(root), ...drawing(root).children].filter(moves);
          expect(pieces.length, `what moves of the ${type}`).toBe(type === "oval" ? 1 : 3);
        }
      },
      status: "holds",
      decision: "Q469",
    },
    {
      id: "Loader.type.pieces-in-turn",
      says: "each bar moves a step after the one before it, and the middle dot apart from the outer two",
      about: "prop type",
      fixture: fixture("Loader", { type: "bars" }),
      assert: ({ root, update }) => {
        const delays = () =>
          [...drawing(root).children].map((piece) => {
            expect(computed(piece, "animation-name"), "a piece moves by itself").not.toBe("none");
            return Number.parseFloat(computed(piece, "animation-delay"));
          });
        const [first = 0, second = 0, third = 0] = delays();
        expect(first, "the first bar before the second").toBeLessThan(second);
        expect(second, "the second bar before the third").toBeLessThan(third);
        update({ type: "dots" });
        const [left, middle, right] = delays();
        expect(left, "the outer dots").toBe(right);
        expect(middle, "the middle dot").not.toBe(left);
      },
      status: "holds",
      decision: "Q469",
    },
    {
      id: "Loader.type.unregistered",
      says: "a type that names no loader draws the oval, which moves",
      about: "prop type",
      fixture: fixture("Loader", { type: "unknown" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-type"), "unknown data-type").toBe("unknown");
        expect(shapeOf(root), "fallback shape").toBe("oval");
        expect(moves(drawing(root)), "fallback animates").toBe(true);
      },
      status: "holds",
      decision: "Q449",
    },
    {
      id: "Loader.size.value",
      says: "size draws the loader at a step of the loader-size scale, at a number of pixels in rem or at a CSS length",
      about: "prop size",
      fixture: fixture("Loader", { size: "lg" }),
      assert: ({ root, update }) => {
        expect(drawnAt(root), "lg").toEqual({ root: "32px 32px", drawing: "32px 32px" });
        update({ size: 48 });
        expect(drawnAt(root), "48").toEqual({ root: "48px 48px", drawing: "48px 48px" });
        update({ size: "3.5rem" });
        expect(drawnAt(root), "3.5rem").toEqual({ root: "56px 56px", drawing: "56px 56px" });
      },
      status: "holds",
    },
    {
      id: "Loader.size.steps",
      says: "the steps xs, sm, md, lg and xl each draw a larger loader than the one before, and no size draws md",
      about: "prop size",
      fixture: fixture("Loader", {}),
      assert: ({ root, update }) => {
        const width = () => Number.parseFloat(computed(drawing(root), "width"));
        const unset = width();
        const steps = ["xs", "sm", "md", "lg", "xl"].map((size) => {
          update({ size });
          return width();
        });
        expect(steps, "each step").toEqual([...new Set(steps)].sort((one, two) => one - two));
        expect(steps[2], "md").toBe(unset);
      },
      status: "holds",
    },
    {
      id: "Loader.size.number-like",
      says: 'size="xl" writes data-size="xl" on the root, and size={100} writes none',
      about: "prop size",
      fixture: fixture("Loader", { size: "xl" }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-size"), "data-size").toBe("xl");
        update({ size: 100 });
        expect(root.hasAttribute("data-size"), "data-size for a number").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Loader.size.percentage",
      says: "size=\"50%\" draws each built-in loader at half its container's width, with and without the library's styles, and follows the container",
      about: "prop size",
      fixture: fixture("Loader", { size: "50%" }),
      assert: ({ root, update }) => {
        const box = root.parentElement;
        if (box === null) throw new Error("the fixture has no container");
        const { width: before } = box.style;
        const drawn = (width: number) => {
          box.style.width = `${width}px`;
          return computed(drawing(root), "width");
        };
        for (const unstyled of [false, true]) {
          for (const type of ["oval", "bars", "dots"]) {
            update({ type, unstyled });
            const label = `${unstyled ? "unstyled" : "styled"} ${type}`;
            expect(drawn(200), `${label} in 200px`).toBe("100px");
            expect(drawn(120), `${label} in 120px`).toBe("60px");
          }
        }
        box.style.width = before;
      },
      status: "holds",
      decision: "Q484",
    },
    {
      id: "Loader.size.percentage-by-variable",
      says: "a percentage that reaches a loader through a custom property is a share of its container's width, and with unstyled a share of the font size",
      about: "variable --loader-size",
      fixture: fixture("Loader", { style: { "--loader-size": "50%", "font-size": "20px" } }),
      assert: ({ root, update }) => {
        const box = root.parentElement;
        if (box === null) throw new Error("the fixture has no container");
        const { width: before, fontSize } = box.style;
        box.style.width = "200px";
        box.style.fontSize = "20px";
        const drawn = () => computed(drawing(root), "width");
        const styled = drawn();
        update({ unstyled: true });
        const given = drawn();
        update({ size: "var(--half)", style: { "--half": "50%", "font-size": "20px" } });
        const named = drawn();
        box.style.width = before;
        box.style.fontSize = fontSize;
        expect(styled, "--loader-size").toBe("100px");
        expect(given, "--loader-size with unstyled").toBe("10px");
        expect(named, "size through another variable with unstyled").toBe("10px");
      },
      status: "holds",
      decision: "Q491",
    },
    {
      id: "Loader.size.width-and-height",
      says: "w and h resize a built-in loader's drawing with its root",
      about: "prop size",
      fixture: fixture("Loader", { w: 64, h: 64 }),
      assert: ({ root, update }) => {
        for (const type of ["oval", "bars", "dots"]) {
          update({ type });
          expect(drawnAt(root), type).toEqual({ root: "64px 64px", drawing: "64px 64px" });
        }
      },
      status: "holds",
      decision: "Q484",
    },
    {
      id: "Loader.size.empty",
      says: 'size="" draws the default size',
      about: "prop size",
      fixture: fixture("Loader", { size: "" }),
      assert: ({ root, update }) => {
        const empty = drawnAt(root);
        update({ size: "md" });
        expect(empty, "an empty size").toEqual(drawnAt(root));
      },
      status: "holds",
      decision: "Q449",
    },
    {
      id: "Loader.size.variable",
      says: "--loader-size sets the size the loader is drawn at",
      about: "variable --loader-size",
      fixture: fixture("Loader", { style: { "--loader-size": "4rem" } }),
      assert: ({ root }) => {
        expect(drawnAt(root), "custom --loader-size").toEqual({
          root: "64px 64px",
          drawing: "64px 64px",
        });
      },
      status: "holds",
    },
    {
      id: "Loader.color.value",
      says: "color paints each built-in shape from a palette's shade or a CSS colour",
      about: "prop color",
      fixture: fixture("Loader", { color: salmon }),
      assert: ({ root, update }) => {
        for (const type of ["oval", "bars", "dots"]) {
          update({ type, color: salmon });
          expect(paintOf(root), `${type} in a css colour`).toBe(salmon);
          update({ color: "red.8" });
          const red = paintOf(root);
          expect(red, `${type} in red.8`).not.toBe(salmon);
          update({ color: "blue.8" });
          expect(paintOf(root), `${type} in blue.8 differs from red.8`).not.toBe(red);
        }
      },
      status: "holds",
    },
    {
      id: "Loader.color.palettes",
      says: "every palette name paints the loader in a colour of its own, and no color paints the primary colour, blue",
      about: "prop color",
      fixture: fixture("Loader", {}),
      assert: ({ root, update }) => {
        const unset = paintOf(root);
        const painted = palettes.map((color) => {
          update({ color });
          return [color, paintOf(root)] as const;
        });
        expect(new Set(painted.map(([, colour]) => colour)).size, "colours").toBe(palettes.length);
        expect(Object.fromEntries(painted)["blue"], "the primary colour").toBe(unset);
      },
      status: "holds",
    },
    {
      id: "Loader.color.variable",
      says: "--loader-color paints the loader",
      about: "variable --loader-color",
      fixture: fixture("Loader", { style: { "--loader-color": olive } }),
      assert: ({ root }) => {
        expect(paintOf(root), "custom --loader-color").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "Loader.children.replace",
      says: "children replace the drawing",
      about: "prop children",
      fixture: fixture("Loader", {}, "Please wait"),
      assert: ({ root }) => {
        expect(root.textContent, "custom children").toBe("Please wait");
        expect(root.querySelector("svg"), "no built-in svg").toBeNull();
      },
      status: "holds",
    },
    {
      id: "Loader.children.box",
      says: "children keep their own size and take the pointer, so a link in a Loader can be pressed",
      about: "prop children",
      fixture: fixture("Loader", { size: "xs" }, [
        unbuilt("Box", { component: "a", href: "#cancel" }, "Cancel the upload"),
      ]),
      assert: ({ root }) => {
        const link = root.querySelector("a");
        if (link === null) throw new Error("the fixture renders no link");
        const inner = link.getBoundingClientRect();
        const outer = root.getBoundingClientRect();
        expect(outer.width, "the root's width").toBeGreaterThanOrEqual(inner.width);
        expect(outer.height, "the root's height").toBeGreaterThanOrEqual(inner.height);
        const pressed = document.elementFromPoint(
          inner.left + inner.width / 2,
          inner.top + inner.height / 2,
        );
        expect(pressed, "the element under the pointer").toBe(link);
      },
      status: "holds",
    },
    {
      id: "Loader.pointer.built-in",
      says: "a built-in loader laid over a control lets a press through to the control",
      about: "every part",
      fixture: fixture("Loader", { size: "xl" }),
      assert: ({ root, update }) => {
        for (const type of ["oval", "bars", "dots"]) {
          update({ type });
          const { left, top, width, height } = root.getBoundingClientRect();
          const pressed = document.elementFromPoint(left + width / 2, top + height / 2);
          expect(pressed, `what lies under the ${type}`).not.toBeNull();
          expect(root.contains(pressed), `the ${type} takes the press`).toBe(false);
        }
      },
      status: "holds",
      decision: "Q492",
    },
    {
      id: "Loader.children.zero",
      says: "children of 0 render as 0",
      about: "prop children",
      fixture: unbuilt("Loader", { children: 0 }),
      assert: ({ root }) => {
        expect(root.textContent, "a zero").toBe("0");
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Loader.children.empty",
      says: "children of an empty string, null or true leave the drawing",
      about: "prop children",
      fixture: unbuilt("Loader", { children: "" }),
      assert: ({ root, update }) => {
        expect(shapeOf(root), "an empty string").toBe("oval");
        for (const children of [null, true]) {
          update({ children });
          expect(shapeOf(root), String(children)).toBe("oval");
        }
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Loader.loaders.custom",
      says: "the loader that loaders holds under type is the root, given the root's class, role, name and data attributes",
      about: "prop loaders",
      fixture: unbuilt("Loader", {
        type: "custom",
        class: "spec-consumer",
        loaders: { custom: customRoot },
      }),
      assert: ({ root, container, classOf }) => {
        expect(root.localName, "the root").toBe("em");
        expect([...container.children].filter(({ localName }) => localName !== "style")).toEqual([
          root,
        ]);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.getAttribute("role"), "role").toBe("status");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("Loading");
        expect(root.getAttribute("data-type"), "data-type").toBe("custom");
      },
      status: "holds",
      decision: "Q448",
    },
    {
      id: "Loader.loaders.custom-box",
      says: "the library gives a custom loader's root no box: it keeps its own display and size and takes the pointer, whatever size is",
      about: "prop loaders",
      fixture: unbuilt("Loader", { type: "custom", size: "xs", loaders: { custom: customRoot } }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("inline");
        expect(computed(root, "pointer-events"), "pointer-events").toBe("auto");
        expect(root.getBoundingClientRect().width, "the root's width").toBeGreaterThan(12);
      },
      status: "holds",
      decision: "Q448",
    },
    {
      id: "Loader.loaders.custom-ignores",
      says: "a custom loader that does not write the props it is given loses the class, the role and the name",
      about: "prop loaders",
      fixture: unbuilt("Loader", {
        type: "custom",
        loaders: { custom: () => document.createElement("em") },
      }),
      assert: ({ root }) => {
        expect(root.localName, "the root").toBe("em");
        expect(root.getAttributeNames(), "its attributes").toEqual([]);
      },
      status: "holds",
      decision: "Q448",
    },
    {
      id: "Loader.loaders.theme-default",
      says: "a theme's default type and loaders for Loader draw the custom loader in a Loader given neither",
      about: "prop loaders",
      fixture: {
        ...fixture("Loader", {}),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Loader: {
                  defaultProps: { type: "custom", loaders: { custom: customRoot } },
                },
              },
            },
          },
        },
      },
      assert: ({ root }) => {
        expect(root.textContent, "the theme's loader").toBe("Custom spinner");
      },
      status: "holds",
    },
    {
      id: "Loader.loaders.adds",
      says: "loaders adds to the built-in loaders: a record without a built-in key, or with one set to undefined, still draws the built-in shape",
      about: "prop loaders",
      fixture: fixture("Loader", { type: "bars", loaders: { custom: customRoot } }),
      assert: ({ root, update }) => {
        expect(shapeOf(root), "a record without bars").toBe("bars");
        update({ type: "oval", loaders: { oval: undefined } });
        expect(shapeOf(root), "oval set to undefined").toBe("oval");
      },
      status: "holds",
      decision: "Q449",
    },
    {
      id: "Loader.loaders.inherited-key",
      says: "loaders ignores keys inherited from Object.prototype",
      about: "prop loaders",
      fixture: fixture("Loader", {
        type: "toString",
        loaders: { custom: customRoot },
      }),
      assert: ({ root }) => {
        expect(shapeOf(root), "built-in fallback").toBe("oval");
        expect(root.textContent, "no prototype string output").toBe("");
      },
      status: "holds",
      decision: "Q449",
    },
    {
      id: "Loader.statics.default-loaders",
      says: "Loader.defaultLoaders holds the built-in loaders by type, and one given back under another type is drawn there",
      about: "prop loaders",
      fixture: fixture("Loader", {}),
      assert: ({ root, update, exports }) => {
        const defaults: unknown = Reflect.get(Object(exports["Loader"]), "defaultLoaders");
        expect(Object.keys(Object(defaults)).sort(), "defaultLoaders").toEqual([
          "bars",
          "dots",
          "oval",
        ]);
        update({ type: "oval", loaders: { oval: Reflect.get(Object(defaults), "bars") } });
        expect(shapeOf(root), "bars under oval").toBe("bars");
      },
      status: "holds",
    },
    {
      id: "Loader.unstyled.keeps-props",
      says: "with unstyled the loader is drawn still, at the size and in the color given, and at the default size with none given",
      about: "every part",
      fixture: unbuilt("Loader", { unstyled: true }),
      assert: ({ root, update }) => {
        const size = () => computed(drawing(root), "width");
        const unset = size();
        for (const type of ["bars", "dots", "oval"]) {
          update({ type });
          expect(root.getAnimations({ subtree: true }), `the unstyled ${type}`).toEqual([]);
        }
        update({ size: "xl", color: salmon });
        expect(size(), "unstyled xl").toBe("40px");
        expect(paintOf(root), "unstyled color").toBe(salmon);
        update({ size: "md" });
        expect(size(), "unstyled md").toBe(unset);
      },
      status: "holds",
      decision: "Q439",
    },
  ],
};
