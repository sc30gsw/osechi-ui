import { expect } from "vite-plus/test";
import { computed, computedAs, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "component",
    "gap",
    "rowGap",
    "columnGap",
    "align",
    "justify",
    "wrap",
    "direction",
    "class",
    "style",
    "ref",
    "classes",
    "styles",
    "unstyled",
    "hiddenFrom",
    "visibleFrom",
    "lightHidden",
    "darkHidden",
  ],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

type FlexEntry = FunctionEntry<typeof reference>;

type Prop = (typeof reference.props)[number];

const content = "Content";

const flex = (props: Props) => unbuilt("Flex", props, content);

const { salmon, olive } = testColours;

const md = 992;

const spacingKeys = ["xs", "sm", "md", "lg", "xl"] as const;

const gapProps = [
  ["gap", ["row-gap", "column-gap"]],
  ["rowGap", ["row-gap"]],
  ["columnGap", ["column-gap"]],
] as const satisfies readonly (readonly [Prop, readonly string[]])[];

const properties: readonly (readonly [Prop, string, string, string])[] = [
  ["align", "align-items", "center", "center"],
  ["justify", "justify-content", "flex-end", "flex-end"],
  ["wrap", "flex-wrap", "wrap", "wrap"],
  ["direction", "flex-direction", "column", "column"],
];

const responsiveProps: readonly (readonly [
  prop: Prop,
  value: { readonly base: string | number; readonly md: string | number },
  property: string,
  computed: { readonly narrow: string; readonly wide: string },
])[] = [
  ["gap", { base: 4, md: 8 }, "row-gap", { narrow: "4px", wide: "8px" }],
  ["gap", { base: 4, md: 8 }, "column-gap", { narrow: "4px", wide: "8px" }],
  ["rowGap", { base: 2, md: 6 }, "row-gap", { narrow: "2px", wide: "6px" }],
  ["columnGap", { base: 3, md: 7 }, "column-gap", { narrow: "3px", wide: "7px" }],
  [
    "align",
    { base: "center", md: "flex-end" },
    "align-items",
    { narrow: "center", wide: "flex-end" },
  ],
  [
    "justify",
    { base: "center", md: "space-between" },
    "justify-content",
    { narrow: "center", wide: "space-between" },
  ],
  ["wrap", { base: "wrap", md: "nowrap" }, "flex-wrap", { narrow: "wrap", wide: "nowrap" }],
  [
    "direction",
    { base: "column", md: "row-reverse" },
    "flex-direction",
    { narrow: "column", wide: "row-reverse" },
  ],
];

const display = (root: HTMLElement) => computed(root, "display");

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
      ["m", 1, "margin-bottom", "1px"],
      ["mx", 2, "margin-left", "2px"],
      ["my", 3, "margin-top", "3px"],
      ["mt", 4, "margin-top", "4px"],
      ["mb", 5, "margin-bottom", "5px"],
      ["mr", 6, "margin-right", "6px"],
      ["ml", 7, "margin-left", "7px"],
      ["me", 8, "margin-right", "8px"],
      ["ms", 9, "margin-left", "9px"],
      ["mis", 10, "margin-left", "10px"],
      ["mie", 11, "margin-right", "11px"],
    ],
  ],
  [
    "paddings",
    [
      ["p", 1, "padding-bottom", "1px"],
      ["px", 2, "padding-left", "2px"],
      ["py", 3, "padding-top", "3px"],
      ["pt", 4, "padding-top", "4px"],
      ["pb", 5, "padding-bottom", "5px"],
      ["pr", 6, "padding-right", "6px"],
      ["pl", 7, "padding-left", "7px"],
      ["pe", 8, "padding-right", "8px"],
      ["ps", 9, "padding-left", "9px"],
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
      ["fz", 13, "font-size", "13px"],
      ["fw", 700, "font-weight", "700"],
      ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
      ["lts", 3, "letter-spacing", "3px"],
      ["ta", "right", "text-align", "right"],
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
      ["display", "block", "display", "block"],
      ["flex", "1 1 7px", "flex-basis", "7px"],
    ],
  ],
];

function stylePropEntry(area: string, props: readonly StyleProp[]): FlexEntry {
  return {
    id: `Flex.style-props.${area}`,
    says: `the style props ${props.map(([prop]) => prop).join(", ")} each set their property on the root of a Flex`,
    about: "every part",
    fixture: fixture("Flex", {}, content),
    assert: ({ root, update }) => {
      for (const [prop, value, property, expected] of props) {
        update({ [prop]: value });
        expect(computed(root, property), prop).toBe(expected);
        update({ [prop]: undefined });
      }
    },
    status: "holds",
  };
}

export const flexSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Flex", reference, fixture: flex, statuses: layoutStatuses }),
    {
      id: "Flex.root.display",
      says: "the root is a flex container, unstyled leaves it a block, and unstyled={false} keeps it a flex container",
      about: "prop unstyled",
      fixture: fixture("Flex", {}, content),
      assert: ({ root, update }) => {
        expect(display(root), "display").toBe("flex");
        update({ unstyled: true });
        expect(display(root), "display with unstyled").toBe("block");
        update({ unstyled: false });
        expect(display(root), "display with unstyled={false}").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Flex.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: fixture("Flex", { class: "spec-consumer" }, content),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Flex.root.others",
      says: "an attribute Flex does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: flex({ "data-given": "given", "aria-label": "label" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Flex.root.id",
      says: 'id="spec-flex" lands on the root',
      about: "every part",
      fixture: fixture("Flex", { id: "spec-flex" }, content),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-flex");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Flex.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: flex({ ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies FlexEntry;
    })(),
    {
      id: "Flex.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: fixture("Flex", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Flex.component.default",
      says: "with no component the root is a div",
      about: "prop component",
      fixture: fixture("Flex", {}, content),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("div");
      },
      status: "holds",
    },
    {
      id: "Flex.component.element",
      says: 'component="section" renders the root as that element, still a flex container',
      about: "prop component",
      fixture: flex({ component: "section" }),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("section");
        expect(display(root), "display").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Flex.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: fixture("Flex", { style: { color: salmon } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Flex.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: flex({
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
      id: "Flex.classes.object",
      says: "classes given a record puts its class on the root",
      about: "prop classes",
      fixture: fixture("Flex", { classes: { root: "spec-root" } }, content),
      assert: ({ root }) => {
        expect(root.classList.contains("spec-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Flex.styles.object",
      says: "styles given a record puts its declarations on the root",
      about: "prop styles",
      fixture: fixture("Flex", { styles: { root: { "outline-color": salmon } } }, content),
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "styles.root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Flex.vars.function",
      says: "vars given a function puts the custom properties it returns for the root on the root",
      about: "every part",
      fixture: flex({ vars: () => ({ root: { "--spec-flex": "3.25rem" } }) }),
      assert: ({ root }) => {
        expect(computed(root, "--spec-flex"), "vars").toBe("3.25rem");
      },
      status: "holds",
    },
    {
      id: "Flex.theme.classes-function",
      says: "a theme's classes for Flex given a function of the theme and the props reach the root",
      about: "every part",
      fixture: {
        ...flex({ "data-test": "spec" }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Flex: {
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
      id: "Flex.theme.styles-function",
      says: "a theme's styles for Flex given a function of the theme and the props reach the root",
      about: "every part",
      fixture: {
        ...flex({ "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Flex: {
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
      id: "Flex.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and leaves it a flex container below",
      about: "prop hiddenFrom",
      fixture: fixture("Flex", { hiddenFrom: "md" }, content),
      assert: async ({ root, atWidth }) => {
        await atWidth(md, () => expect(display(root), "at md").toBe("none"));
        await atWidth(md - 1, () => expect(display(root), "below md").toBe("flex"));
      },
      status: "holds",
    },
    {
      id: "Flex.visibility.visible-from",
      says: "visibleFrom leaves the root a flex container at and above its breakpoint and hides it below",
      about: "prop visibleFrom",
      fixture: fixture("Flex", { visibleFrom: "md" }, content),
      assert: async ({ root, atWidth }) => {
        await atWidth(md, () => expect(display(root), "at md").toBe("flex"));
        await atWidth(md - 1, () => expect(display(root), "below md").toBe("none"));
      },
      status: "holds",
    },
    {
      id: "Flex.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and darkHidden leaves it a flex container",
      about: "prop lightHidden",
      fixture: {
        ...fixture("Flex", { lightHidden: true }, content),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(display(root), "lightHidden").toBe("none");
        update({ lightHidden: undefined, darkHidden: true });
        expect(display(root), "darkHidden").toBe("flex");
      },
      status: "holds",
    },
    {
      id: "Flex.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and lightHidden leaves it a flex container",
      about: "prop darkHidden",
      fixture: {
        ...fixture("Flex", { darkHidden: true }, content),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(display(root), "darkHidden").toBe("none");
        update({ darkHidden: undefined, lightHidden: true });
        expect(display(root), "lightHidden").toBe("flex");
      },
      status: "holds",
    },
    ...stylePropGroups.map(([area, props]) => stylePropEntry(area, props)),
    {
      id: "Flex.gap.length",
      says: 'gap, rowGap and columnGap given "2rem" or 12 set the gaps they name, a number in pixels',
      about: "prop gap",
      fixture: fixture("Flex", {}, content),
      assert: ({ root, update }) => {
        for (const [prop, gaps] of gapProps) {
          for (const [value, expected] of [
            ["2rem", "32px"],
            [12, "12px"],
          ] as const) {
            update({ [prop]: value });
            for (const gap of gaps)
              expect(computed(root, gap), `${prop}=${value}: ${gap}`).toBe(expected);
            update({ [prop]: undefined });
          }
        }
      },
      status: "holds",
    },
    {
      id: "Flex.gap.spacing",
      says: "gap, rowGap and columnGap given a key of the spacing scale, xs to xl, set the gaps they name to the spacing p takes for that key",
      about: "prop rowGap",
      fixture: fixture("Flex", {}, content),
      assert: ({ root, update }) => {
        for (const key of spacingKeys) {
          update({ p: key });
          const spacing = computed(root, "padding-top");
          update({ p: undefined });
          for (const [prop, gaps] of gapProps) {
            update({ [prop]: key });
            for (const gap of gaps)
              expect(computed(root, gap), `${prop}=${key}: ${gap}`).toBe(spacing);
            update({ [prop]: undefined });
          }
        }
      },
      status: "holds",
    },
    {
      id: "Flex.gap.two-values",
      says: 'gap="1rem 2rem" sets the row gap to the first value and the column gap to the second',
      about: "prop gap",
      fixture: fixture("Flex", { gap: "1rem 2rem" }, content),
      assert: ({ root }) => {
        expect(computed(root, "row-gap"), "row-gap").toBe("16px");
        expect(computed(root, "column-gap"), "column-gap").toBe("32px");
      },
      status: "holds",
    },
    {
      id: "Flex.gap.precedence",
      says: "rowGap and columnGap win over gap",
      about: "prop columnGap",
      fixture: fixture("Flex", { gap: "2rem", rowGap: "1rem", columnGap: "0.5rem" }, content),
      assert: ({ root }) => {
        expect(computed(root, "row-gap"), "row-gap").toBe("16px");
        expect(computed(root, "column-gap"), "column-gap").toBe("8px");
      },
      status: "holds",
    },
    ...properties.map(([prop, property, value, expected]): FlexEntry => ({
      id: `Flex.${prop}.value`,
      says: `${prop}="${value}" sets ${property} on the root to ${expected}`,
      about: `prop ${prop}`,
      fixture: flex({ [prop]: value }),
      assert: ({ root }) => {
        expect(computed(root, "display"), "display").toBe("flex");
        expect(computed(root, property), property).toBe(computedAs(property, expected));
      },
      status: "holds",
    })),
    {
      id: "Flex.responsive.values",
      says: "each Flex prop given a value per breakpoint sets its base below the breakpoint and its value from the breakpoint up, and adds no style element to the document",
      about: "every part",
      fixture: fixture("Flex", {}, content),
      assert: async ({ root, update, atWidth }) => {
        const styleElements = () => document.querySelectorAll("style").length;
        const before = styleElements();
        for (const [size, width] of [
          ["narrow", md - 1],
          ["wide", md],
        ] as const) {
          await atWidth(width, () => {
            for (const [prop, value, property, expected] of responsiveProps) {
              update({ [prop]: value });
              expect(styleElements(), `${prop}: style elements`).toBe(before);
              expect(computed(root, property), `${prop}: ${property} at ${width}`).toBe(
                computedAs(property, expected[size]),
              );
              update({ [prop]: undefined });
            }
          });
        }
      },
      status: "holds",
    },
    {
      id: "Flex.unstyled.keeps-props",
      says: "with unstyled, a Flex made a flex container by display still takes every Flex prop, rowGap over gap",
      about: "prop unstyled",
      fixture: fixture(
        "Flex",
        {
          unstyled: true,
          display: "flex",
          gap: "2rem",
          rowGap: "1rem",
          align: "center",
          justify: "space-between",
          wrap: "wrap",
          direction: "column",
        },
        content,
      ),
      assert: ({ root }) => {
        expect(display(root), "display").toBe("flex");
        expect(computed(root, "column-gap"), "gap").toBe("32px");
        expect(computed(root, "row-gap"), "rowGap").toBe("16px");
        expect(computed(root, "align-items"), "align").toBe("center");
        expect(computed(root, "justify-content"), "justify").toBe("space-between");
        expect(computed(root, "flex-wrap"), "wrap").toBe("wrap");
        expect(computed(root, "flex-direction"), "direction").toBe("column");
      },
      status: "holds",
    },
  ],
};
