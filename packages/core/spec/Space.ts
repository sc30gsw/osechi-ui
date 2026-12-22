import { expect } from "vite-plus/test";
import { fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["w", "h", "miw", "mih"],
  parts: ["root"],
  variables: [],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type SpaceEntry = FunctionEntry<typeof reference>;

const content = "Content";

const { salmon, olive } = testColours;

const breakpointPixels = { sm: 768, md: 992 } as const;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

const sizeOf = (root: HTMLElement) => {
  const style = getComputedStyle(root);
  return {
    width: style.width,
    "min-width": style.minWidth,
    height: style.height,
    "min-height": style.minHeight,
  };
};

const inFlexRow = (props: Record<string, unknown>) =>
  unbuilt("Box", { display: "flex" }, [unbuilt("Space", { ...props, "data-space": "" })]);

const spaceIn = (container: HTMLElement): HTMLElement => {
  const found = container.querySelector<HTMLElement>("[data-space]");
  if (found === null) throw new Error("the fixture renders no Space");
  return found;
};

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

function stylePropEntry(area: string, props: readonly StyleProp[]): SpaceEntry {
  return {
    id: `Space.style-props.${area}`,
    says: `the style props ${props.map(([prop]) => prop).join(", ")} each set their property on the root, which takes back its value when the prop is taken away`,
    about: "every part",
    fixture: unbuilt("Space", {}),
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

export const spaceSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Space",
      reference,
      fixture: (props) => unbuilt("Space", props),
      statuses: layoutStatuses,
    }),
    {
      id: "Space.root.class",
      says: "class lands on the root beside the class of its part",
      about: "every part",
      fixture: unbuilt("Space", { class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Space.root.others",
      says: "an attribute Space does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: unbuilt("Space", { "data-given": "given", "aria-label": "label" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Space.root.id",
      says: 'id="spec-space" lands on the root',
      about: "every part",
      fixture: unbuilt("Space", { id: "spec-space" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-space");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Space.root.ref",
        says: "ref receives the root element, a div",
        about: "every part",
        fixture: unbuilt("Space", { ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(root.localName, "the root").toBe("div");
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies SpaceEntry;
    })(),
    {
      id: "Space.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: unbuilt("Space", {}, content),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Space.style.object",
      says: "style given an object puts its declarations on the root",
      about: "every part",
      fixture: unbuilt("Space", { style: { color: salmon } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Space.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "every part",
      fixture: unbuilt("Space", {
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
      id: "Space.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and shows it below",
      about: "every part",
      fixture: unbuilt("Space", { hiddenFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), "at md").toBe(true));
        await atWidth(md - 1, () => expect(hidden(root), "below md").toBe(false));
      },
      status: "holds",
    },
    {
      id: "Space.visibility.visible-from",
      says: "visibleFrom shows the root at and above its breakpoint and hides it below",
      about: "every part",
      fixture: unbuilt("Space", { visibleFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), "at md").toBe(false));
        await atWidth(md - 1, () => expect(hidden(root), "below md").toBe(true));
      },
      status: "holds",
    },
    {
      id: "Space.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root and darkHidden does not",
      about: "every part",
      fixture: {
        ...unbuilt("Space", { lightHidden: true }),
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
      id: "Space.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root and lightHidden does not",
      about: "every part",
      fixture: {
        ...unbuilt("Space", { darkHidden: true }),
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
      id: "Space.mod.string",
      says: 'mod="test" writes data-test on the root',
      about: "every part",
      fixture: unbuilt("Space", { mod: "test" }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "data-test").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Space.mod.record",
      says: "mod given a record writes each key that has a value as a data attribute, prefixing data-",
      about: "every part",
      fixture: unbuilt("Space", { mod: { "data-a": "x", b: "y", off: false } }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-a"), "data-a").toBe("x");
        expect(root.getAttribute("data-b"), "b").toBe("y");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Space.mod.nested",
      says: "mod given a list with a record inside nested lists writes the record's values",
      about: "every part",
      fixture: unbuilt("Space", { mod: ["test", [[{ "data-test-2": "test-2" }]]] }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-test"), "mod's string").toBe(true);
        expect(root.getAttribute("data-test-2"), "mod's nested record").toBe("test-2");
      },
      status: "holds",
    },
    {
      id: "Space.styles-api.objects",
      says: "classes, styles and attributes given as objects and vars given as a function reach the root",
      about: "every part",
      fixture: unbuilt("Space", {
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
      id: "Space.size.width",
      says: 'w sets the width and the minimum width to the same value, for a number in rem ("40") and a spacing key ("md")',
      about: "prop w",
      fixture: fixture("Space", { w: 40 }),
      assert: ({ root, update }) => {
        expect(sizeOf(root).width, "width").toBe("40px");
        expect(sizeOf(root)["min-width"], "min-width").toBe("40px");
        update({ w: "md" });
        expect(sizeOf(root).width, "width of md").toBe("16px");
        expect(sizeOf(root)["min-width"], "min-width of md").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "Space.size.height",
      says: 'h sets the height and the minimum height to the same value, for a number in rem ("24") and a spacing key ("xl")',
      about: "prop h",
      fixture: fixture("Space", { h: 24 }),
      assert: ({ root, update }) => {
        expect(sizeOf(root).height, "height").toBe("24px");
        expect(sizeOf(root)["min-height"], "min-height").toBe("24px");
        update({ h: "xl" });
        expect(sizeOf(root).height, "height of xl").toBe("32px");
        expect(sizeOf(root)["min-height"], "min-height of xl").toBe("32px");
      },
      status: "holds",
    },
    {
      id: "Space.size.minimum",
      says: "miw and mih replace the minimum width and height w and h give, which keep the width and height, and null leaves w and h as the minimum",
      about: "prop miw",
      fixture: fixture("Space", { w: "3rem", h: "3rem", miw: "1rem", mih: "2rem" }),
      assert: ({ root, update }) => {
        expect(sizeOf(root), "miw and mih").toEqual({
          width: "48px",
          "min-width": "16px",
          height: "48px",
          "min-height": "32px",
        });
        update({ miw: null, mih: null });
        expect(sizeOf(root), "null").toEqual({
          width: "48px",
          "min-width": "48px",
          height: "48px",
          "min-height": "48px",
        });
      },
      status: "holds",
    },
    {
      id: "Space.size.responsive",
      says: "w and h given a value per breakpoint set the width and minimum width, and the height and minimum height, at each",
      about: "prop h",
      fixture: fixture("Space", { w: { base: 8, md: 40 }, h: { base: 4, sm: 20 } }),
      assert: async ({ root, atWidth }) => {
        const { sm, md } = breakpointPixels;
        await atWidth(sm - 1, () =>
          expect(sizeOf(root), "below sm").toEqual({
            width: "8px",
            "min-width": "8px",
            height: "4px",
            "min-height": "4px",
          }),
        );
        await atWidth(md, () =>
          expect(sizeOf(root), "at md").toEqual({
            width: "40px",
            "min-width": "40px",
            height: "20px",
            "min-height": "20px",
          }),
        );
      },
      status: "holds",
    },
    {
      id: "Space.size.responsive-minimum",
      says: "miw and mih given values from a breakpoint up replace w and h at every width, so below that breakpoint the minimum is the browser's",
      about: "prop mih",
      fixture: inFlexRow({ w: 40, h: 40, miw: { md: 10 }, mih: { md: 20 } }),
      assert: async ({ container, atWidth }) => {
        const space = spaceIn(container);
        const { md } = breakpointPixels;
        await atWidth(md - 1, () => {
          expect(sizeOf(space)["min-width"], "min-width below md").toBe("auto");
          expect(sizeOf(space)["min-height"], "min-height below md").toBe("auto");
        });
        await atWidth(md, () => {
          expect(sizeOf(space)["min-width"], "min-width at md").toBe("10px");
          expect(sizeOf(space)["min-height"], "min-height at md").toBe("20px");
        });
      },
      status: "holds",
    },
    {
      id: "Space.size.empty-minimum",
      says: 'miw="" and mih="" replace w and h as the minimum, so the root has the browser\'s minimum and keeps the width and height',
      about: "prop miw",
      fixture: inFlexRow({ w: 40, h: 40, miw: "", mih: "" }),
      assert: ({ container }) => {
        const space = spaceIn(container);
        expect(sizeOf(space), "empty miw and mih").toEqual({
          width: "40px",
          "min-width": "auto",
          height: "40px",
          "min-height": "auto",
        });
      },
      status: "holds",
    },
    {
      id: "Space.size.unstyled",
      says: "unstyled keeps the minimum width and height w and h give",
      about: "every part",
      fixture: unbuilt("Space", { w: 40, h: 24, unstyled: true }),
      assert: ({ root }) => {
        const { width, height, ...minimums } = sizeOf(root);
        expect({ width, height }, "width and height").toEqual({ width: "40px", height: "24px" });
        expect(minimums, "unstyled minimums").toEqual({
          "min-width": "40px",
          "min-height": "24px",
        });
      },
      status: { until: "Space 1", fails: "unstyled minimums: expected" },
    },
    {
      id: "Space.size.theme-default",
      says: "a theme's default h for Space sets the minimum height too",
      about: "prop h",
      fixture: {
        ...unbuilt("Space", {}),
        provider: { unbuilt: { theme: { components: { Space: { defaultProps: { h: 24 } } } } } },
      },
      assert: ({ root }) => {
        expect(sizeOf(root)["min-height"], "min-height").toBe("24px");
      },
      status: "holds",
    },
  ],
};
