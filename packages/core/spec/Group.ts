import { expect } from "vite-plus/test";
import { computed, computedAs, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "justify",
    "align",
    "wrap",
    "gap",
    "grow",
    "preventGrowOverflow",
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
  variables: [
    "--group-gap",
    "--group-align",
    "--group-justify",
    "--group-wrap",
    "--group-child-width",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type GroupEntry = FunctionEntry<typeof reference>;

const texts = ["One", "Two"] as const;

const content = texts.join("");

const group = (props: Props, children: readonly string[] = texts) =>
  unbuilt(
    "Group",
    props,
    children.map((text) => fixture("Box", {}, text)),
  );

const { salmon, olive } = testColours;

const md = 992;

const layoutProps = [
  ["align", "--group-align", "align-items", "end", "center"],
  ["justify", "--group-justify", "justify-content", "center", "flex-start"],
  ["wrap", "--group-wrap", "flex-wrap", "nowrap", "wrap"],
] as const;

const display = (root: HTMLElement) => computed(root, "display");

const gaps = (root: HTMLElement) => [computed(root, "row-gap"), computed(root, "column-gap")];

const layoutDefaults = [
  ["flex-direction", "row"],
  ["align-items", "center"],
  ["justify-content", "flex-start"],
  ["flex-wrap", "wrap"],
] as const;

const laidOut = (root: HTMLElement) => layoutDefaults.map(([property]) => computed(root, property));

const asByDefault = () => layoutDefaults.map(([property, value]) => computedAs(property, value));

const widths = (root: HTMLElement) =>
  [...root.children].map((child) => child.getBoundingClientRect().width);

const rows = (root: HTMLElement) =>
  new Set([...root.children].map((child) => child.getBoundingClientRect().top)).size;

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

function stylePropEntry(area: string, props: readonly StyleProp[]): GroupEntry {
  return {
    id: `Group.style-props.${area}`,
    says: `the style props ${props.map(([prop]) => prop).join(", ")} each set their property on the root of a Group`,
    about: "every part",
    fixture: group({}),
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

export const groupSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Group", reference, fixture: group, statuses: layoutStatuses }),
    {
      id: "Group.root.display",
      says: "the root is a flex container, unstyled leaves it a block, and unstyled={false} keeps it a flex container",
      about: "prop unstyled",
      fixture: group({}),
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
      id: "Group.root.class",
      says: "class lands on the root beside the class of its part",
      about: "prop class",
      fixture: group({ class: "spec-consumer" }),
      assert: ({ root, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the given class").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Group.root.others",
      says: "an attribute Group does not read, such as data-given or aria-label, lands on the root",
      about: "every part",
      fixture: group({ "data-given": "given", "aria-label": "label" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
      },
      status: "holds",
    },
    {
      id: "Group.root.id",
      says: 'id="spec-group" lands on the root',
      about: "every part",
      fixture: group({ id: "spec-group" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-group");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Group.root.ref",
        says: "ref receives the root element",
        about: "prop ref",
        fixture: group({ ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies GroupEntry;
    })(),
    {
      id: "Group.root.children",
      says: "children render inside the root",
      about: "every part",
      fixture: group({}),
      assert: ({ root }) => {
        expect(root.textContent, "children").toBe(content);
      },
      status: "holds",
    },
    {
      id: "Group.style.object",
      says: "style given an object puts its declarations on the root",
      about: "prop style",
      fixture: group({ style: { color: salmon } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).color, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Group.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "prop style",
      fixture: group({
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
      id: "Group.classes.object",
      says: "classes given a record puts its class on the root",
      about: "prop classes",
      fixture: group({ classes: { root: "spec-root" } }),
      assert: ({ root }) => {
        expect(root.classList.contains("spec-root"), "classes.root").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Group.styles.object",
      says: "styles given a record puts its declarations on the root",
      about: "prop styles",
      fixture: group({ styles: { root: { "outline-color": salmon } } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "styles.root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Group.theme.classes-function",
      says: "a theme's classes for Group given a function of the theme and the props reach the root",
      about: "every part",
      fixture: {
        ...group({ "data-test": "spec" }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Group: {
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
      id: "Group.theme.styles-function",
      says: "a theme's styles for Group given a function of the theme and the props reach the root",
      about: "every part",
      fixture: {
        ...group({ "data-test": salmon }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                Group: {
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
      id: "Group.visibility.hidden-from",
      says: "hiddenFrom hides the root at and above its breakpoint and leaves it a flex container below",
      about: "prop hiddenFrom",
      fixture: group({ hiddenFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        await atWidth(md, () => expect(display(root), "at md").toBe("none"));
        await atWidth(md - 1, () => expect(display(root), "below md").toBe("flex"));
      },
      status: "holds",
    },
    {
      id: "Group.visibility.visible-from",
      says: "visibleFrom leaves the root a flex container at and above its breakpoint and hides it below",
      about: "prop visibleFrom",
      fixture: group({ visibleFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        await atWidth(md, () => expect(display(root), "at md").toBe("flex"));
        await atWidth(md - 1, () => expect(display(root), "below md").toBe("none"));
      },
      status: "holds",
    },
    {
      id: "Group.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and darkHidden leaves it a flex container",
      about: "prop lightHidden",
      fixture: {
        ...group({ lightHidden: true }),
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
      id: "Group.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and lightHidden leaves it a flex container",
      about: "prop darkHidden",
      fixture: {
        ...group({ darkHidden: true }),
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
      id: "Group.layout.defaults",
      says: "with no props the root is a row that starts at the left, centres its children, wraps and spaces them by the md step, and carries no data-grow",
      about: "prop wrap",
      fixture: group({}),
      assert: ({ root, update }) => {
        expect(laidOut(root), "layout").toEqual(asByDefault());
        expect(root.hasAttribute("data-grow"), "data-grow").toBe(false);
        const unset = computed(root, "column-gap");
        update({ gap: "md" });
        expect(unset, "gap").toBe(computed(root, "column-gap"));
      },
      status: "holds",
    },
    {
      id: "Group.layout.box-sizing",
      says: 'a width counts the root\'s own padding, so w="100%" ends where its parent does',
      about: "every part",
      fixture: group({ w: 200, px: 20 }),
      assert: ({ root, update }) => {
        expect(root.getBoundingClientRect().width, "width").toBe(200);
        update({ w: "100%" });
        expect(root.getBoundingClientRect().right, "right edge").toBe(
          root.parentElement?.getBoundingClientRect().right,
        );
      },
      status: "holds",
    },
    ...layoutProps.map(([prop, variable, property, value]): GroupEntry => ({
      id: `Group.${prop}.variable`,
      says: `${prop}="${value}" sets ${variable} and the root's ${property}`,
      about: `variable ${variable}`,
      fixture: group({ [prop]: value }),
      assert: ({ root }) => {
        expect(computed(root, variable), variable).toBe(value);
        expect(computed(root, property), property).toBe(computedAs(property, value));
      },
      status: "holds",
    })),
    ...layoutProps.map(([prop, variable, property, value, fallback]): GroupEntry => ({
      id: `Group.${prop}.variable-given`,
      says: `${variable} given through vars sets the root's ${property} over ${prop}, and ${prop}="initial" gives the default, ${fallback}`,
      about: `prop ${prop}`,
      fixture: group({ [prop]: fallback, vars: () => ({ root: { [variable]: value } }) }),
      assert: ({ root, update }) => {
        expect(computed(root, property), "vars").toBe(computedAs(property, value));
        update({ vars: undefined, [prop]: "initial" });
        expect(computed(root, property), "initial").toBe(computedAs(property, fallback));
      },
      status: "holds",
    })),
    {
      id: "Group.gap.length",
      says: 'gap given "2rem" or 12 sets --group-gap and both gaps, a number in pixels',
      about: "variable --group-gap",
      fixture: group({ gap: "2rem" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--group-gap"), "--group-gap").toBe("2rem");
        expect(gaps(root), "gap=2rem").toEqual(["32px", "32px"]);
        update({ gap: 12 });
        expect(gaps(root), "gap=12").toEqual(["12px", "12px"]);
      },
      status: "holds",
    },
    {
      id: "Group.gap.bare-number",
      says: 'gap="8" and gap="0" are pixels, as gap={8} and gap={0} are, and with grow each child keeps its share of one row',
      about: "prop gap",
      fixture: unbuilt("Group", { gap: "8", grow: true, w: 400 }, [
        fixture("Box", {}, "A label that is wider than its share of the row"),
        fixture("Box", {}, "A label that is wider than its share of the row"),
      ]),
      assert: ({ root, update }) => {
        expect(gaps(root), 'gap="8"').toEqual(["8px", "8px"]);
        expect(widths(root), 'shares with gap="8"').toEqual([196, 196]);
        update({ gap: "0" });
        expect(gaps(root), 'gap="0"').toEqual(["0px", "0px"]);
        expect(widths(root), 'shares with gap="0"').toEqual([200, 200]);
      },
      status: "holds",
    },
    {
      id: "Group.gap.spacing",
      says: "gap given a key of the spacing scale, xs to xl, sets both gaps to the spacing p takes for that key",
      about: "prop gap",
      fixture: group({}),
      assert: ({ root, update }) => {
        for (const key of ["xs", "sm", "md", "lg", "xl"]) {
          update({ gap: key, p: key });
          const spacing = computed(root, "padding-top");
          expect(gaps(root), `gap=${key}`).toEqual([spacing, spacing]);
        }
      },
      status: "holds",
    },
    {
      id: "Group.gap.two-values",
      says: 'gap="1rem 2rem" sets the row gap to the first value and the column gap to the second',
      about: "prop gap",
      fixture: group({ gap: "1rem 2rem" }),
      assert: ({ root }) => {
        expect(gaps(root), "gap").toEqual(["16px", "32px"]);
      },
      status: "holds",
    },
    {
      id: "Group.gap.missing",
      says: 'gap={null} and gap="initial" keep the md gap, and with grow each child keeps the share it has with gap="md"',
      about: "prop gap",
      fixture: unbuilt("Group", { gap: "md", grow: true, w: 200 }, [
        fixture("Box", { w: 95 }, "One"),
        fixture("Box", { w: 95 }, "Two"),
      ]),
      assert: ({ root, update }) => {
        const md = gaps(root);
        const share = widths(root);
        expect(rows(root), "rows with gap=md").toBe(1);
        update({ gap: null });
        expect(gaps(root), "gap={null}").toEqual(md);
        expect(widths(root), "shares with gap={null}").toEqual(share);
        update({ gap: "initial" });
        expect(gaps(root), "gap=initial").toEqual(md);
        expect(widths(root), "shares with gap=initial").toEqual(share);
      },
      status: "holds",
      decision: "Q470",
    },
    {
      id: "Group.grow.data",
      says: "grow writes data-grow, and grow={false} or no grow writes none",
      about: "prop grow",
      fixture: group({ grow: true }),
      assert: ({ root, update }) => {
        expect(root.getAttribute("data-grow"), "data-grow").toBe("true");
        for (const grow of [false, undefined]) {
          update({ grow });
          expect(root.hasAttribute("data-grow"), `data-grow with grow={${grow}}`).toBe(false);
        }
      },
      status: "holds",
    },
    {
      id: "Group.grow.share",
      says: "with grow each of n children grows to (100% + gap) / n - gap of the row, whatever its content, through --group-child-width",
      about: "variable --group-child-width",
      fixture: group({ grow: true, gap: 20, w: 400 }, ["One", "A label that is much longer"]),
      assert: ({ root }) => {
        expect(computed(root, "--group-child-width"), "--group-child-width").not.toBe("");
        expect(widths(root), "children").toEqual([190, 190]);
      },
      status: "holds",
    },
    {
      id: "Group.grow.padded-child",
      says: "with grow a child's own padding counts in its share, so the children stay on one row",
      about: "prop grow",
      fixture: unbuilt("Group", { grow: true, gap: 0, w: 400 }, [
        fixture("Box", { px: 30 }, "A label that is wider than its share of the row"),
        fixture("Box", { px: 30 }, "A label that is wider than its share of the row"),
      ]),
      assert: ({ root }) => {
        expect(widths(root), "children").toEqual([200, 200]);
        expect(rows(root), "rows").toBe(1);
      },
      status: "holds",
    },
    {
      id: "Group.grow.child-keeps-own",
      says: "with grow a child's own maw and flex win over its share",
      about: "prop grow",
      fixture: unbuilt("Group", { grow: true, gap: 0, w: 400 }, [
        fixture("Box", { maw: 60 }, "One"),
        fixture("Box", { flex: "0 0 80px" }, "Two"),
      ]),
      assert: ({ root }) => {
        expect(widths(root), "children").toEqual([60, 80]);
      },
      status: "holds",
    },
    {
      id: "Group.grow.off",
      says: "without grow each child is as wide as its content",
      about: "prop grow",
      fixture: group({ w: 400 }, ["One", "Two"]),
      assert: ({ root }) => {
        const [first] = root.children;
        expect(first === undefined ? "" : computed(first as HTMLElement, "flex-grow")).toBe("0");
        expect(
          widths(root).reduce((sum, width) => sum + width, 0),
          "children",
        ).toBeLessThan(200);
      },
      status: "holds",
    },
    {
      id: "Group.grow.mod",
      says: "a mod that names data-grow writes the attribute and grows no child, since only the grow prop does",
      about: "prop grow",
      fixture: group({ w: 400, mod: { "data-grow": true } }, ["One", "Two"]),
      assert: ({ root, update }) => {
        expect(root.hasAttribute("data-grow"), "data-grow").toBe(true);
        const [first] = root.children;
        expect(first === undefined ? "" : computed(first as HTMLElement, "flex-grow")).toBe("0");
        const byContent = widths(root);
        update({ mod: undefined });
        expect(widths(root), "children without the mod").toEqual(byContent);
      },
      status: "holds",
      decision: "Q473",
    },
    {
      id: "Group.grow.overflow",
      says: "preventGrowOverflow={false} lets a growing child take more than its share, and preventGrowOverflow holds it to it",
      about: "prop preventGrowOverflow",
      fixture: unbuilt("Group", { grow: true, preventGrowOverflow: false, gap: 0, w: 400 }, [
        fixture("Box", { w: 300 }, "One"),
        fixture("Box", {}, "Two"),
      ]),
      assert: ({ root, update }) => {
        expect(widths(root)[0], "the wide child").toBeGreaterThan(300);
        update({ preventGrowOverflow: true });
        expect(widths(root), "children").toEqual([200, 200]);
      },
      status: "holds",
    },
    {
      id: "Group.grow.share-follows-gap",
      says: "a --group-gap given through vars moves each growing child's share with the gap it draws",
      about: "variable --group-gap",
      fixture: group({ grow: true, w: 400, vars: () => ({ root: { "--group-gap": "40px" } }) }),
      assert: ({ root }) => {
        expect(gaps(root), "gap").toEqual(["40px", "40px"]);
        expect(widths(root), "children").toEqual([180, 180]);
      },
      status: "holds",
      decision: "Q470",
    },
    {
      id: "Group.children.falsy",
      says: "null, undefined, booleans and an empty string render nothing and take no share of the row",
      about: "every part",
      fixture: unbuilt("Group", { grow: true, gap: 0, w: 400 }),
      assert: ({ root, update }) => {
        const child = () => document.createElement("div");
        update({ children: [undefined, null, child(), false, "", true, [child(), null]] });
        expect(root.textContent, "text").toBe("");
        expect(widths(root), "children").toEqual([200, 200]);
      },
      status: "holds",
    },
    {
      id: "Group.children.zero",
      says: "a 0 child renders and takes its share of the row",
      about: "every part",
      fixture: unbuilt("Group", { grow: true, gap: 0, w: 400 }),
      assert: ({ root, update }) => {
        update({ children: [0, document.createElement("div")] });
        expect(root.textContent, "text").toBe("0");
        expect(widths(root), "children").toEqual([200]);
      },
      status: "holds",
      decision: "Q46",
    },
    {
      id: "Group.children.counted-as-rendered",
      says: "a component that renders nothing takes no share of the row, and each child of a list takes its own",
      about: "every part",
      fixture: unbuilt("Group", { grow: true, gap: 0, w: 400 }),
      assert: ({ root, update }) => {
        const child = () => document.createElement("div");
        update({ children: [child(), () => null] });
        expect(widths(root), "beside a child that renders nothing").toEqual([400]);
        update({ children: [() => [child(), child()]] });
        expect(widths(root), "a list").toEqual([200, 200]);
      },
      status: "holds",
      decision: "Q471",
    },
    {
      id: "Group.children.nested-own-variables",
      says: "a Group inside a growing Group keeps its own gap, layout and unheld children",
      about: "every part",
      fixture: unbuilt(
        "Group",
        { grow: true, gap: 40, align: "flex-end", justify: "center", wrap: "nowrap", w: 400 },
        [
          fixture("Group", { grow: true, preventGrowOverflow: false, w: 400 }, [
            fixture("Box", { w: 300 }, "One"),
            fixture("Box", {}, "Two"),
          ]),
        ],
      ),
      assert: ({ root }) => {
        const inner = root.firstElementChild as HTMLElement;
        expect(laidOut(inner), "layout").toEqual(asByDefault());
        expect(gaps(inner), "gap").not.toEqual(gaps(root));
        expect(widths(inner)[0], "the wide child").toBeGreaterThan(300);
      },
      status: "holds",
      decision: "Q472",
    },
    {
      id: "Group.unstyled.keeps-child-width",
      says: "with unstyled, grow still writes --group-child-width on the root, and grows no child",
      about: "prop unstyled",
      fixture: group({ unstyled: true, display: "flex", grow: true }),
      assert: ({ root }) => {
        const [first] = root.children;
        expect(first === undefined ? "" : computed(first as HTMLElement, "flex-grow")).toBe("0");
        expect(computed(root, "--group-child-width"), "--group-child-width").toContain("/ 2");
      },
      status: { until: "Group 2", fails: "--group-child-width: expected" },
    },
    {
      id: "Group.unstyled.keeps-props",
      says: "with unstyled, gap, align, justify and wrap still write their variables on the root",
      about: "prop unstyled",
      fixture: group({
        unstyled: true,
        gap: "2rem",
        align: "end",
        justify: "center",
        wrap: "nowrap",
      }),
      assert: ({ root }) => {
        expect(
          ["--group-gap", ...layoutProps.map(([, variable]) => variable)].map((variable) =>
            computed(root, variable),
          ),
          "variables",
        ).toEqual(["2rem", "end", "center", "nowrap"]);
      },
      status: "holds",
    },
  ],
};
