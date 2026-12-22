import { expect } from "vite-plus/test";
import { computed, computedAs, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type {
  Children,
  Fixture,
  FunctionEntry,
  FunctionSpec,
  Props,
  Reference,
} from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: [
    "gap",
    "rowGap",
    "columnGap",
    "grow",
    "justify",
    "align",
    "columns",
    "overflow",
    "type",
    "breakpoints",
  ],
  parts: ["root", "inner", "container", "col"],
  variables: [
    "--grid-gap",
    "--grid-row-gap",
    "--grid-column-gap",
    "--grid-justify",
    "--grid-align",
    "--grid-overflow",
  ],
  exports: ["Grid.Col"],
  polymorphic: false,
} as const satisfies Reference;

type GridEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;

const breakpointPixels = { xs: 576, sm: 768, md: 992, lg: 1200, xl: 1408 } as const;

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

const gapVariants = [
  ["gap", "gap", "column-gap"],
  ["rowGap", "row-gap", "row-gap"],
  ["columnGap", "column-gap", "column-gap"],
] as const;

const col = { of: "GridCol", part: "root" } as const;

const innerPart = { of: "Grid", part: "inner" } as const;

const grid = (props: Props, cols: Children = [fixture("GridCol", {}, "One")]) =>
  unbuilt("Grid", props, cols);

const columns = (props: Props, gridProps: Props = {}) =>
  grid({ gap: "0rem", ...gridProps }, [unbuilt("GridCol", props, "One")]);

const inBox = (width: number | string, props: Props, cols: Children) =>
  fixture("Box", { w: width }, [unbuilt("Grid", props, cols)]);

const oneOf = (...columnProps: readonly Props[]): Children =>
  columnProps.map((props) => unbuilt("GridCol", props, "One"));

const themed = (built: Fixture, components: Props): Fixture => ({
  ...built,
  provider: { unbuilt: { theme: { components } } },
});

const widthOf = (element: HTMLElement | undefined) =>
  Math.round(element?.getBoundingClientRect().width ?? Number.NaN);

const topOf = (element: HTMLElement | undefined) =>
  Math.round(element?.getBoundingClientRect().top ?? Number.NaN);

const leftOf = (element: HTMLElement | undefined) =>
  Math.round(element?.getBoundingClientRect().left ?? Number.NaN);

const hidden = (element: HTMLElement | undefined) =>
  element !== undefined && getComputedStyle(element).display === "none";

const stylePropCases = [
  ["m", 1, "margin-top", "1px"],
  ["p", 2, "padding-top", "2px"],
  ["c", salmon, "color", salmon],
  ["bg", olive, "background-color", olive],
  ["opacity", 0.5, "opacity", "0.5"],
  ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
  ["fz", 20, "font-size", "20px"],
  ["h", 50, "height", "50px"],
  ["bd", `3px solid ${salmon}`, "border-top-width", "3px"],
  ["pos", "relative", "position", "relative"],
  ["display", "flex", "display", "flex"],
] as const;

function widthShare(container: HTMLElement, element: HTMLElement): number {
  const whole = container.getBoundingClientRect().width;
  return Math.round((element.getBoundingClientRect().width / whole) * 1000) / 1000;
}

export const gridSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "Grid",
      reference,
      fixture: (props) => grid({ type: "container", ...props }),
      statuses: layoutStatuses,
    }),
    {
      id: "Grid.gap.length",
      says: "gap sets --grid-gap and the space between columns and rows, md being the default",
      about: "variable --grid-gap",
      fixture: grid({ gap: "2rem" }),
      assert: ({ root, at }) => {
        expect(computed(root, "--grid-gap"), "--grid-gap").toBe("2rem");
        expect(computed(at({ part: "inner" }), "column-gap"), "column-gap").toBe("32px");
        expect(computed(at({ part: "inner" }), "row-gap"), "row-gap").toBe("32px");
      },
      status: "holds",
    },
    {
      id: "Grid.row-gap.length",
      says: "rowGap sets --grid-row-gap and the space between rows, over gap",
      about: "variable --grid-row-gap",
      fixture: grid({ gap: "2rem", rowGap: "1rem" }),
      assert: ({ root, at }) => {
        expect(computed(root, "--grid-row-gap"), "--grid-row-gap").toBe("1rem");
        expect(computed(at({ part: "inner" }), "row-gap"), "row-gap").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "Grid.row-gap.number",
      says: "rowGap given a number of pixels takes it in rem",
      about: "prop rowGap",
      fixture: grid({ rowGap: 8 }),
      assert: ({ at }) => {
        expect(computed(at({ part: "inner" }), "row-gap"), "row-gap").toBe("8px");
      },
      status: "holds",
    },
    {
      id: "Grid.column-gap.length",
      says: "columnGap sets --grid-column-gap and the space between columns, over gap",
      about: "variable --grid-column-gap",
      fixture: grid({ gap: "2rem", columnGap: "0.5rem" }),
      assert: ({ root, at }) => {
        expect(computed(root, "--grid-column-gap"), "--grid-column-gap").toBe("0.5rem");
        expect(computed(at({ part: "inner" }), "column-gap"), "column-gap").toBe("8px");
      },
      status: "holds",
    },
    {
      id: "Grid.column-gap.number",
      says: "columnGap given a number of pixels takes it in rem",
      about: "prop columnGap",
      fixture: grid({ columnGap: 8 }),
      assert: ({ at }) => {
        expect(computed(at({ part: "inner" }), "column-gap"), "column-gap").toBe("8px");
      },
      status: "holds",
    },
    {
      id: "Grid.gap.bare-number",
      says: 'gap="8" and gap="0" are pixels, as gap={8} and gap={0} are, and the columns keep their shares',
      about: "prop gap",
      fixture: grid({ gap: "8", w: 300 }, oneOf({ span: 6 }, { span: 6 }, { span: 12 })),
      assert: ({ all, at, update }) => {
        expect(all(col).map(widthOf), 'gap="8"').toEqual([146, 146, 300]);
        expect(computed(at(innerPart), "row-gap"), 'row-gap of gap="8"').toBe("8px");
        update({ gap: "0" });
        expect(all(col).map(widthOf), 'gap="0"').toEqual([150, 150, 300]);
      },
      status: "holds",
    },
    {
      id: "Grid.gap.one-axis-invalid",
      says: "a rowGap or columnGap that CSS cannot use leaves the gap of the other axis",
      about: "prop columnGap",
      fixture: grid({ rowGap: 8, columnGap: "-8px" }),
      assert: ({ at, update }) => {
        expect(computed(at(innerPart), "row-gap"), "row-gap beside a bad columnGap").toBe("8px");
        update({ rowGap: "-8px", columnGap: 8 });
        expect(computed(at(innerPart), "column-gap"), "column-gap beside a bad rowGap").toBe("8px");
      },
      status: "holds",
    },
    {
      id: "Grid.justify.center",
      says: 'justify="center" sets --grid-justify and centres the columns in the inner part',
      about: "variable --grid-justify",
      fixture: grid({ justify: "center" }),
      assert: ({ root, at }) => {
        expect(computed(root, "--grid-justify"), "--grid-justify").toBe("center");
        expect(computed(at({ part: "inner" }), "justify-content"), "justify-content").toBe(
          "center",
        );
      },
      status: "holds",
    },
    {
      id: "Grid.justify.default",
      says: "with no justify the columns start at the left",
      about: "prop justify",
      fixture: grid({}),
      assert: ({ at }) => {
        expect(computed(at({ part: "inner" }), "justify-content"), "justify-content").toBe(
          computedAs("justify-content", "flex-start"),
        );
      },
      status: "holds",
    },
    {
      id: "Grid.align.center",
      says: 'align="center" sets --grid-align and the inner part\'s align-items, stretch being the default',
      about: "variable --grid-align",
      fixture: grid({}),
      assert: ({ root, at, update }) => {
        expect(computed(at({ part: "inner" }), "align-items"), "default").toBe("stretch");
        update({ align: "center" });
        expect(computed(root, "--grid-align"), "--grid-align").toBe("center");
        expect(computed(at({ part: "inner" }), "align-items"), "align-items").toBe("center");
      },
      status: "holds",
    },
    {
      id: "Grid.align.end",
      says: 'align="flex-end" lines the columns up at the bottom of the row',
      about: "prop align",
      fixture: grid({ align: "flex-end" }),
      assert: ({ at }) => {
        expect(computed(at({ part: "inner" }), "align-items"), "align-items").toBe(
          computedAs("align-items", "flex-end"),
        );
      },
      status: "holds",
    },
    {
      id: "Grid.overflow.hidden",
      says: 'overflow="hidden" sets --grid-overflow and the root\'s overflow, visible being the default',
      about: "variable --grid-overflow",
      fixture: grid({}),
      assert: ({ root, update }) => {
        expect(computed(root, "overflow"), "default").toBe("visible");
        update({ overflow: "hidden" });
        expect(computed(root, "--grid-overflow"), "--grid-overflow").toBe("hidden");
        expect(computed(root, "overflow"), "overflow").toBe("hidden");
      },
      status: "holds",
    },
    {
      id: "Grid.overflow.auto",
      says: 'overflow="auto" scrolls the root',
      about: "prop overflow",
      fixture: grid({ overflow: "auto" }),
      assert: ({ root }) => {
        expect(computed(root, "overflow"), "overflow").toBe("auto");
      },
      status: "holds",
    },
    {
      id: "Grid.columns.share",
      says: "a column of span 6 takes half the row of 12 columns, and a quarter of columns={24}",
      about: "prop columns",
      fixture: columns({ span: 6 }),
      assert: ({ at, update }) => {
        const inner = at({ part: "inner" });
        expect(widthShare(inner, at(col)), "span 6 of 12").toBe(0.5);
        update({ columns: 24 });
        expect(widthShare(inner, at(col)), "span 6 of 24").toBe(0.25);
      },
      status: "holds",
    },
    {
      id: "Grid.grow.fills",
      says: "grow makes every column of a row grow to fill it",
      about: "prop grow",
      fixture: columns({ span: 3 }, { grow: true }),
      assert: ({ at }) => {
        expect(widthShare(at({ part: "inner" }), at(col)), "a grown column").toBe(1);
      },
      status: "holds",
    },
    {
      id: "Grid.type.container-part",
      says: 'type="container" renders the container part, an inline-size query container around the root',
      about: "prop type",
      fixture: grid({ type: "container" }),
      assert: ({ root, at }) => {
        const container = at({ part: "container" });
        expect(computed(container, "container-type"), "container-type").toBe("inline-size");
        expect(container.contains(root) && container !== root, "the root inside it").toBe(true);
      },
      status: "holds",
    },
    {
      id: "Grid.type.media-parts",
      says: "with media queries no container part renders",
      about: "part container",
      fixture: grid({}),
      assert: ({ parts }) => {
        expect(parts(), "parts").toEqual(["col", "inner", "root"]);
      },
      status: "holds",
    },
    {
      id: "Grid.type.container-widths",
      says: "breakpoints set the container widths at which a column's keyed span applies",
      about: "prop breakpoints",
      fixture: grid(
        {
          gap: "0rem",
          type: "container",
          breakpoints: { xs: "1px", sm: "2px", md: "3px", lg: "4px", xl: "100000px" },
        },
        [unbuilt("GridCol", { span: { base: 12, xs: 6, xl: 3 } }, "One")],
      ),
      assert: ({ at }) => {
        expect(widthShare(at({ part: "inner" }), at(col)), "span at xs and above, below xl").toBe(
          0.5,
        );
      },
      status: "holds",
    },
    {
      id: "Grid.parts.inner",
      says: "the root holds the inner part, a wrapping flex row of the columns",
      about: "part inner",
      fixture: grid({}),
      assert: ({ root, at }) => {
        const inner = at({ part: "inner" });
        expect(inner.parentElement, "the inner part's parent").toBe(root);
        expect(computed(inner, "display"), "display").toBe("flex");
        expect(computed(inner, "flex-wrap"), "flex-wrap").toBe("wrap");
      },
      status: "holds",
    },
    {
      id: "Grid.parts.col",
      says: "classes, styles and attributes given for col reach each Grid.Col",
      about: "part col",
      fixture: grid({
        classes: { col: "from-the-grid" },
        attributes: { col: { "data-from-grid": "col" } },
      }),
      assert: ({ at }) => {
        expect(at(col).classList.contains("from-the-grid"), "classes.col").toBe(true);
        expect(at(col).getAttribute("data-from-grid"), "attributes.col").toBe("col");
      },
      status: "holds",
    },
    {
      id: "Grid.statics.col",
      says: "Grid carries GridCol as Grid.Col, and a column's span, offset, order and align place it in the row",
      about: "export Grid.Col",
      fixture: columns({ span: 4, offset: 4, order: 2, align: "flex-end" }),
      assert: ({ exports, at }) => {
        expect(Reflect.get(Object(exports.Grid), "Col"), "Grid.Col").toBe(exports.GridCol);
        const placed = at(col);
        const inner = at({ part: "inner" });
        expect(widthShare(inner, placed), "span 4 of 12").toBe(0.333);
        expect(
          Math.round(
            ((placed.getBoundingClientRect().left - inner.getBoundingClientRect().left) /
              inner.getBoundingClientRect().width) *
              1000,
          ) / 1000,
          "offset 4 of 12",
        ).toBe(0.333);
        expect(computed(placed, "order"), "order").toBe("2");
        expect(computed(placed, "align-self"), "align").toBe(computedAs("align-self", "flex-end"));
      },
      status: "holds",
    },
    {
      id: "Grid.root.class",
      says: 'with type="container", class lands on the root beside its part\'s class, and not on the inner or the container part',
      about: "every part",
      fixture: grid({ type: "container", class: "spec-consumer" }),
      assert: ({ root, all, at, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the root").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        const others = [at({ part: "inner" }), at({ part: "container" }), ...all(col)];
        expect(
          others.filter((element) => element.classList.contains("spec-consumer")),
          "other parts",
        ).toEqual([]);
      },
      status: "holds",
    },
    {
      id: "Grid.root.others",
      says: 'with type="container", an id and an attribute Grid does not read, such as data-given or aria-label, land on the root alone',
      about: "every part",
      fixture: grid({
        type: "container",
        id: "spec-grid",
        "data-given": "given",
        "aria-label": "label",
      }),
      assert: ({ root, container }) => {
        expect(root.id, "id").toBe("spec-grid");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
        expect([...container.querySelectorAll("[data-given]")], "data-given").toEqual([root]);
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Grid.root.ref",
        says: 'with type="container", ref receives the root, not the container part',
        about: "every part",
        fixture: grid({ type: "container", ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies GridEntry;
    })(),
    {
      id: "Grid.root.children",
      says: "children render inside the inner part, in order",
      about: "part inner",
      fixture: grid({}, [fixture("GridCol", {}, "One"), fixture("GridCol", {}, "Two")]),
      assert: ({ at, all }) => {
        expect([...at({ part: "inner" }).children], "the inner part's children").toEqual(all(col));
        expect(at({ part: "inner" }).textContent, "their order").toBe("OneTwo");
      },
      status: "holds",
    },
    {
      id: "Grid.style.object",
      says: "style given an object puts its declarations on the root",
      about: "every part",
      fixture: grid({ type: "container", style: { "outline-color": salmon } }),
      assert: ({ root, at }) => {
        expect(getComputedStyle(root).outlineColor, "root").toBe(salmon);
        expect(getComputedStyle(at({ part: "inner" })).outlineColor, "inner").not.toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Grid.style.list-of-functions",
      says: "style given a list of functions calls each with the theme, a later result winning",
      about: "every part",
      fixture: grid({
        style: [
          (theme: unknown) => ({ color: olive, "outline-color": theme === undefined ? "" : olive }),
          () => ({ color: salmon }),
        ],
      }),
      assert: ({ root }) => {
        const style = getComputedStyle(root);
        expect(style.outlineColor, "the first function, given the theme").toBe(olive);
        expect(style.color, "the later function").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Grid.visibility.by-width",
      says: 'hiddenFrom="md" hides the root at and above md, and visibleFrom="md" hides it below',
      about: "every part",
      fixture: fixture("Box", {}, [
        unbuilt("Grid", { hiddenFrom: "md" }),
        unbuilt("Grid", { visibleFrom: "md" }),
      ]),
      assert: async ({ all, atWidth }) => {
        const { md } = breakpointPixels;
        const both = () => all({ of: "Grid", part: "root" }).map(hidden);
        await atWidth(md, () => expect(both(), `at ${md}px`).toEqual([true, false]));
        await atWidth(md - 1, () => expect(both(), `below ${md}px`).toEqual([false, true]));
      },
      status: "holds",
    },
    {
      id: "Grid.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root, and darkHidden does not",
      about: "every part",
      fixture: {
        ...grid({ lightHidden: true }),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false, darkHidden: true });
        expect(hidden(root), "darkHidden").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Grid.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root, and lightHidden does not",
      about: "every part",
      fixture: {
        ...grid({ darkHidden: true }),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false, lightHidden: true });
        expect(hidden(root), "lightHidden").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Grid.style-props.root",
      says: 'with type="container", a style prop of each group (margin, padding, colour, font, size, border, position) sets its property on the root, display included',
      about: "every part",
      fixture: grid({ type: "container" }),
      assert: ({ root, update }) => {
        for (const [prop, value, property, expected] of stylePropCases) {
          update({ [prop]: value });
          expect(computed(root, property), prop).toBe(expected);
          update({ [prop]: undefined });
        }
      },
      status: "holds",
    },
    {
      id: "Grid.mod.forms",
      says: "mod given a string writes that data attribute, and given a record writes each key with a value as one, on the root alone",
      about: "every part",
      fixture: grid({ type: "container", mod: "test" }),
      assert: ({ root, update, container }) => {
        expect(root.hasAttribute("data-test"), "a string").toBe(true);
        update({ mod: { "data-a": "x", camelCase: "v", off: false } });
        expect([...container.querySelectorAll("[data-a=x]")], "data-a").toEqual([root]);
        expect(root.getAttribute("data-camel-case"), "camelCase").toBe("v");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
      },
      status: "holds",
    },
    {
      id: "Grid.classes.object",
      says: "classes given an object puts each class on the part it names, root, inner, container and col",
      about: "every part",
      decision: "Q432",
      fixture: grid({
        type: "container",
        classes: Object.fromEntries(reference.parts.map((part) => [part, `spec-${part}`])),
      }),
      assert: ({ container, root, at }) => {
        const having = (name: string) => [...container.querySelectorAll(`.${name}`)];
        expect(having("spec-root"), "root").toEqual([root]);
        expect(having("spec-inner"), "inner").toEqual([at({ part: "inner" })]);
        expect(having("spec-container"), "container").toEqual([at({ part: "container" })]);
        expect(having("spec-col"), "col").toEqual([at(col)]);
      },
      status: "holds",
    },
    {
      id: "Grid.styles.object",
      says: "styles given an object puts each part's declarations on that part, root, inner, container and col",
      about: "every part",
      fixture: grid({
        type: "container",
        styles: {
          root: { "scroll-margin-top": "1px" },
          inner: { "scroll-margin-top": "2px" },
          container: { "scroll-margin-top": "3px" },
          col: { "scroll-margin-top": "4px" },
        },
      }),
      assert: ({ root, at }) => {
        const parts = [root, at({ part: "inner" }), at({ part: "container" }), at(col)];
        expect(
          parts.map((part) => computed(part, "scroll-margin-top")),
          "root, inner, container, col",
        ).toEqual(["1px", "2px", "3px", "4px"]);
      },
      status: "holds",
    },
    {
      id: "Grid.theme.functions",
      says: "a theme's components classes and styles given as functions reach the parts",
      about: "every part",
      fixture: themed(grid({ type: "container" }), {
        Grid: {
          classes: () => ({ root: "from-the-theme", inner: "from-the-theme-inner" }),
          styles: () => ({ root: { "outline-color": salmon } }),
        },
      }),
      assert: ({ root, at }) => {
        expect(root.classList.contains("from-the-theme"), "classes.root").toBe(true);
        expect(at({ part: "inner" }).classList.contains("from-the-theme-inner"), "inner").toBe(
          true,
        );
        expect(getComputedStyle(root).outlineColor, "styles.root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "Grid.unstyled.look",
      says: "unstyled drops the flex row from the inner part and the query container from the container part, and every part keeps its stable class",
      about: "every part",
      fixture: grid({ type: "container", unstyled: true }),
      assert: ({ at, parts }) => {
        expect(computed(at({ part: "inner" }), "display"), "inner").toBe("block");
        expect(computed(at({ part: "container" }), "container-type"), "container").toBe("normal");
        expect(parts(), "parts").toEqual(["col", "container", "inner", "root"]);
      },
      status: "holds",
    },
    {
      id: "Grid.unstyled.columns",
      says: "unstyled drops the look of the Grid's columns too",
      about: "part col",
      decision: "Q465",
      fixture: grid({ gap: 0, w: 300, unstyled: true }, oneOf({ span: 6 }, { span: 6 })),
      assert: ({ all, update }) => {
        const found = () => ({
          shrink: all(col).map((column) => computed(column, "flex-shrink")),
          widths: all(col).map(widthOf),
        });
        expect(found(), "unstyled").toEqual({ shrink: ["1", "1"], widths: [300, 300] });
        update({ unstyled: false });
        expect(found(), "unstyled={false}").toEqual({ shrink: ["0", "0"], widths: [150, 150] });
      },
      status: "holds",
    },
    {
      id: "Grid.layout.box-sizing",
      says: 'a width and a height count the Grid\'s own padding, so w="100%" with padding stays inside the parent',
      about: "every part",
      fixture: inBox(300, { w: "100%", h: 100, p: 20 }, oneOf({})),
      assert: ({ at }) => {
        const { width, height } = at({ of: "Grid", part: "root" }).getBoundingClientRect();
        expect([width, height], "the root's width and height").toEqual([300, 100]);
      },
      status: "holds",
    },
    {
      id: "Grid.nested.own-defaults",
      says: "a Grid inside a column keeps its own defaults: it takes neither the outer Grid's justify and align, nor its columns the outer column's order and align",
      about: "every part",
      decision: "Q463",
      fixture: grid({ justify: "center", align: "center" }, [
        unbuilt("GridCol", { order: 2, align: "end" }, [grid({}, oneOf({}))]),
      ]),
      assert: ({ all }) => {
        const [outer, inner] = all(innerPart);
        const [outerColumn, innerColumn] = all(col);
        const row = (part: HTMLElement) => [
          computed(part, "justify-content"),
          computed(part, "align-items"),
        ];
        const place = (column: HTMLElement) => [
          computed(column, "order"),
          computed(column, "align-self"),
        ];
        expect([row(outer), place(outerColumn)], "the outer Grid").toEqual([
          ["center", "center"],
          ["2", "end"],
        ]);
        expect([row(inner), place(innerColumn)], "the inner Grid").toEqual([
          [computedAs("justify-content", "flex-start"), "stretch"],
          ["0", "auto"],
        ]);
      },
      status: "holds",
    },
    {
      id: "Grid.gap.default",
      says: 'with no gap the columns and the rows are spaced as gap="md" spaces them',
      about: "prop gap",
      fixture: grid({}),
      assert: ({ at, update }) => {
        const gaps = () =>
          ["column-gap", "row-gap"].map((property) => computed(at({ part: "inner" }), property));
        const unset = gaps();
        update({ gap: "md" });
        expect(unset, "no gap against md").toEqual(gaps());
        expect(unset[0], "a gap").not.toBe("0px");
      },
      status: "holds",
    },
    ...gapVariants.map(([prop, area, property]): GridEntry => ({
      id: `Grid.${area}.steps`,
      says: `${prop} given each step of the spacing scale, xs to xl, spaces the columns or rows it names, each step wider than the one before`,
      about: `prop ${prop}`,
      fixture: grid({}),
      assert: ({ at, update }) => {
        const widths = steps.map((step) => {
          update({ [prop]: step });
          return Number.parseFloat(computed(at({ part: "inner" }), property));
        });
        expect(widths, "xs to xl").toEqual(widths.toSorted((a, b) => a - b));
        expect(new Set(widths).size, "distinct steps").toBe(steps.length);
      },
      status: "holds",
    })),
    ...gapVariants.map(([prop, area, property]): GridEntry => ({
      id: `Grid.${area}.responsive`,
      says: `${prop} keyed by breakpoints follows the viewport's width: { base: 4, md: "2rem" } is 4 pixels below md and 32 from md`,
      about: `prop ${prop}`,
      fixture: grid({ [prop]: { base: 4, md: "2rem" } }),
      assert: async ({ at, atWidth }) => {
        const { md } = breakpointPixels;
        const found = () => computed(at({ part: "inner" }), property);
        await atWidth(md - 1, () => expect(found(), "below md").toBe("4px"));
        await atWidth(md, () => expect(found(), "md").toBe("32px"));
      },
      status: "holds",
    })),
    {
      id: "Grid.row-gap.falls-back",
      says: 'rowGap={{ md: "2rem" }} with gap="1rem" keeps gap\'s space between the rows below md',
      about: "prop rowGap",
      fixture: grid({ gap: "1rem", rowGap: { md: "2rem" } }),
      assert: async ({ at, atWidth }) => {
        const { md } = breakpointPixels;
        const found = () => computed(at({ part: "inner" }), "row-gap");
        await atWidth(md - 1, () => expect(found(), "below md").toBe("16px"));
        await atWidth(md, () => expect(found(), "md").toBe("32px"));
      },
      status: "holds",
    },
    {
      id: "Grid.columns.default",
      says: "with no columns a row holds 12, so a column of span 3 takes a quarter",
      about: "prop columns",
      fixture: columns({ span: 3 }),
      assert: ({ at }) => {
        expect(widthShare(at({ part: "inner" }), at(col)), "span 3").toBe(0.25);
      },
      status: "holds",
    },
    {
      id: "Grid.grow.off",
      says: "grow={false} leaves a column at its span, as no grow does",
      about: "prop grow",
      fixture: columns({ span: 3 }, { grow: false }),
      assert: ({ at, update }) => {
        const share = () => widthShare(at({ part: "inner" }), at(col));
        expect(share(), "grow={false}").toBe(0.25);
        update({ grow: undefined });
        expect(share(), "no grow").toBe(0.25);
      },
      status: "holds",
    },
    {
      id: "Grid.type.container-name",
      says: "with type container, the container part is a query container named osechi-grid, so a consumer's styles can query it by name",
      about: "part container",
      fixture: grid({ type: "container" }),
      assert: ({ at }) => {
        expect(computed(at({ part: "container" }), "container-name"), "container-name").toBe(
          "osechi-grid",
        );
      },
      status: "holds",
    },
    {
      id: "Grid.type.media",
      says: "with no type, a keyed span and a keyed gap follow the viewport's width, not the Grid's",
      about: "prop type",
      fixture: inBox(300, { gap: { base: 0, sm: 30 } }, oneOf({ span: { base: 12, sm: 6 } })),
      assert: async ({ at, atWidth }) => {
        const { sm } = breakpointPixels;
        await atWidth(sm - 1, () => expect(widthOf(at(col)), "below sm").toBe(300));
        await atWidth(sm, () => expect(widthOf(at(col)), "a 300 pixel Grid at sm").toBe(135));
      },
      status: "holds",
    },
    {
      id: "Grid.type.container-gap",
      says: "with type container, a keyed gap, rowGap and columnGap apply from the given widths of the Grid's own container, whatever the viewport",
      about: "prop breakpoints",
      fixture: inBox(
        400,
        {
          type: "container",
          breakpoints: { xs: "100px", sm: "200px", md: "500px", lg: "600px", xl: "700px" },
          gap: { base: 0, sm: 8, md: 16 },
          rowGap: { lg: 24 },
          columnGap: { xl: 40 },
        },
        oneOf({}),
      ),
      assert: async ({ at, update, atWidth }) => {
        const gaps = () => [
          computed(at(innerPart), "column-gap"),
          computed(at(innerPart), "row-gap"),
        ];
        await atWidth(1500, () => expect(gaps(), "400 pixels wide").toEqual(["8px", "8px"]));
        const wider = [
          [500, ["16px", "16px"]],
          [600, ["16px", "24px"]],
          [700, ["40px", "24px"]],
        ] as const;
        for (const [w, expected] of wider) {
          update({ w });
          expect(gaps(), `${w} pixels wide`).toEqual(expected);
        }
      },
      status: "holds",
    },
    {
      id: "Grid.type.container-library-widths",
      says: "with type container and no breakpoints, a keyed value applies once the Grid's container is the library's width for its breakpoint",
      about: "prop type",
      decision: "Q48",
      fixture: inBox(
        breakpointPixels.sm - 1,
        { type: "container", gap: 0 },
        oneOf({ span: { base: 12, sm: 6 } }),
      ),
      assert: ({ at, update }) => {
        const share = () => widthShare(at(innerPart), at(col));
        expect(share(), "a pixel short of sm").toBe(1);
        update({ w: breakpointPixels.sm });
        expect(share(), "sm wide").toBe(0.5);
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.default",
      says: "a column with no span spans 12 columns: the whole row of 12 and half of columns={24}",
      about: "part col",
      fixture: columns({}),
      assert: ({ at, update }) => {
        const share = () => widthShare(at({ part: "inner" }), at(col));
        expect(share(), "12 columns").toBe(1);
        update({ columns: 24 });
        expect(share(), "24 columns").toBe(0.5);
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.share",
      says: "columns of spans that add up to 12 fill a row with the gaps between them: 3, 4 and 5 of a 616 pixel row with 16 pixel gaps",
      about: "export Grid.Col",
      fixture: inBox(616, { gap: "1rem" }, oneOf({ span: 3 }, { span: 4 }, { span: 5 })),
      assert: ({ all }) => {
        const [three, four, five] = all(col);
        expect([three, four, five].map(widthOf), "widths").toEqual([142, 195, 247]);
        expect([three, four, five].map(topOf), "one row").toEqual([
          topOf(three),
          topOf(three),
          topOf(three),
        ]);
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.all-columns",
      says: "a column that spans every column of the Grid is as wide as it, under a gap that CSS cannot use too",
      about: "prop columns",
      fixture: grid({ columns: 6, gap: "8px 20px", w: 300 }, oneOf({ span: 6 })),
      assert: ({ all }) => {
        expect(all(col).map(widthOf), "widths").toEqual([300]);
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.padding",
      says: "a column's share counts its own padding: two padded columns of span 6 stay in one row, and one of span 12 stays inside its Grid",
      about: "export Grid.Col",
      fixture: inBox(300, { gap: 0 }, oneOf({ span: 6, p: 20 }, { span: 6, p: 20 }, { p: 20 })),
      assert: ({ all }) => {
        const [first, second, whole] = all(col);
        expect([first, second, whole].map(widthOf), "widths").toEqual([150, 150, 300]);
        expect(topOf(second), "one row").toBe(topOf(first));
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.full-row",
      says: "as many columns of span 1 as the Grid has columns stay in one row, at a fractional width of the Grid too",
      about: "prop columns",
      fixture: fixture("Box", {}, [
        inBox(
          "2200.234375px",
          { columns: 24, gap: "1rem" },
          oneOf(...Array.from({ length: 24 }, () => ({ span: 1 }))),
        ),
      ]),
      assert: ({ all }) => {
        const found = all(col);
        expect(found.length, "columns").toBe(24);
        expect(topOf(found.at(-1)), "the last column's top").toBe(topOf(found[0]));
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.auto",
      says: 'columns with span="auto" share the width a column of span 6 leaves',
      about: "export Grid.Col",
      fixture: inBox(600, { gap: 0 }, oneOf({ span: "auto" }, { span: 6 }, { span: "auto" })),
      assert: ({ all }) => {
        expect(all(col).map(widthOf), "widths").toEqual([150, 300, 150]);
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.content",
      says: 'a column with span="content" is as wide as its content',
      about: "export Grid.Col",
      fixture: inBox(600, { gap: 0 }, [
        unbuilt("GridCol", { span: "content" }, [fixture("Box", { w: 90 }, "One")]),
        unbuilt("GridCol", { span: "auto" }, "Two"),
      ]),
      assert: ({ all }) => {
        expect(all(col).map(widthOf), "widths").toEqual([90, 510]);
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.zero",
      says: "span={0} gives the column no size of its own: it is as wide as its content and does not grow",
      about: "export Grid.Col",
      fixture: inBox(600, { gap: 0 }, [
        unbuilt("GridCol", { span: 0 }, [fixture("Box", { w: 90 }, "One")]),
      ]),
      assert: ({ at }) => {
        expect(widthOf(at(col)), "width").toBe(90);
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.responsive",
      says: 'span={{ base: "content", sm: 6, lg: "auto" }} changes the column at each breakpoint of the viewport, and span={{ sm: 6 }} spans 12 below sm',
      about: "export Grid.Col",
      fixture: inBox(600, { gap: 0 }, [
        unbuilt("GridCol", { span: { base: "content", sm: 6, lg: "auto" } }, [
          fixture("Box", { w: 90 }, "One"),
        ]),
        unbuilt("GridCol", { span: { sm: 6 } }, "Two"),
      ]),
      assert: async ({ all, atWidth }) => {
        const { sm, lg } = breakpointPixels;
        const widths = () => all(col).map(widthOf);
        await atWidth(sm - 1, () => expect(widths(), "below sm").toEqual([90, 600]));
        await atWidth(sm, () => expect(widths(), "sm").toEqual([300, 300]));
        await atWidth(lg, () => expect(widths(), "lg").toEqual([300, 300]));
        await atWidth(lg, () =>
          expect(computed(all(col)[0] ?? document.body, "flex-grow"), "auto grows").toBe("1"),
        );
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.container",
      says: "in a Grid with type container, span, offset, order and align keyed by breakpoints apply from the Grid's container widths",
      about: "prop breakpoints",
      fixture: inBox(
        400,
        {
          type: "container",
          breakpoints: { xs: "100px", sm: "500px", md: "2000px", lg: "2100px", xl: "2200px" },
          gap: 0,
        },
        oneOf({
          span: { base: 12, sm: 3 },
          offset: { sm: 6 },
          order: { sm: 2 },
          align: { sm: "center" },
        }),
      ),
      assert: async ({ at, update, atWidth }) => {
        const found = () => ({
          width: widthOf(at(col)),
          left: leftOf(at(col)) - leftOf(at(innerPart)),
          order: computed(at(col), "order"),
          align: computed(at(col), "align-self"),
        });
        await atWidth(1500, () =>
          expect(found(), "400 pixels wide").toEqual({
            width: 400,
            left: 0,
            order: "0",
            align: "auto",
          }),
        );
        update({ w: 600 });
        expect(found(), "600 pixels wide").toEqual({
          width: 150,
          left: 300,
          order: "2",
          align: "center",
        });
      },
      status: "holds",
    },
    {
      id: "Grid.col-span.grow",
      says: 'under a Grid with grow, columns of any span fill their row, a span of "content" growing from its content',
      about: "prop grow",
      fixture: inBox(600, { gap: 0, grow: true }, [
        unbuilt("GridCol", { span: "content" }, [fixture("Box", { w: 100 }, "One")]),
        unbuilt("GridCol", { span: 4 }, "Two"),
      ]),
      assert: ({ all }) => {
        expect(all(col).map(widthOf), "widths").toEqual([250, 350]);
      },
      status: "holds",
    },
    {
      id: "Grid.col-offset.share",
      says: "offset={n} starts the column where the column after n others starts, gaps included",
      about: "export Grid.Col",
      fixture: fixture("Box", { w: 616 }, [
        unbuilt("Grid", { gap: "1rem" }, oneOf({ span: 3, offset: 4 })),
        unbuilt("Grid", { gap: "1rem" }, oneOf({ span: 4 }, { span: 3 })),
      ]),
      assert: ({ all }) => {
        const [moved, , second] = all(col);
        expect(leftOf(moved), "left").toBe(leftOf(second));
      },
      status: "holds",
    },
    {
      id: "Grid.col-offset.responsive",
      says: "offset={{ base: 6, sm: 0, lg: 3 }} moves the column at each breakpoint of the viewport, and 0 takes the offset away",
      about: "export Grid.Col",
      fixture: inBox(600, { gap: 0 }, oneOf({ span: 3, offset: { base: 6, sm: 0, lg: 3 } })),
      assert: async ({ at, atWidth }) => {
        const { sm, lg } = breakpointPixels;
        const left = () => leftOf(at(col)) - leftOf(at(innerPart));
        await atWidth(sm - 1, () => expect(left(), "below sm").toBe(300));
        await atWidth(sm, () => expect(left(), "sm").toBe(0));
        await atWidth(lg, () => expect(left(), "lg").toBe(150));
      },
      status: "holds",
    },
    {
      id: "Grid.col-order.responsive",
      says: "order places the columns in the row, keyed by breakpoints of the viewport too, and 0 is an order",
      about: "export Grid.Col",
      fixture: inBox(600, {}, oneOf({ span: 6, order: { base: 2, sm: 0 } }, { span: 6, order: 1 })),
      assert: async ({ all, atWidth }) => {
        const { sm } = breakpointPixels;
        const firstIsLeft = () => leftOf(all(col)[0]) < leftOf(all(col)[1]);
        await atWidth(sm - 1, () => expect(firstIsLeft(), "below sm").toBe(false));
        await atWidth(sm, () => expect(firstIsLeft(), "sm").toBe(true));
      },
      status: "holds",
    },
    {
      id: "Grid.col-align.responsive",
      says: "align sets the column's align-self over the Grid's align, keyed by breakpoints of the viewport too",
      about: "export Grid.Col",
      fixture: grid(
        { align: "center" },
        oneOf({ align: "stretch" }, { align: { sm: "flex-end" } }, {}),
      ),
      assert: async ({ all, atWidth }) => {
        const { sm } = breakpointPixels;
        const found = () => all(col).map((column) => computed(column, "align-self"));
        await atWidth(sm - 1, () =>
          expect(found(), "below sm").toEqual(["stretch", "auto", "auto"]),
        );
        await atWidth(sm, () =>
          expect(found(), "sm").toEqual(["stretch", computedAs("align-self", "flex-end"), "auto"]),
        );
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "Grid.col.consumer-props",
        says: "a column takes class, id, a ref, children and an attribute it does not read on its own element, beside its stable classes",
        about: "part col",
        fixture: grid({}, [
          unbuilt(
            "GridCol",
            {
              class: "spec-consumer",
              id: "spec-col",
              "data-given": "given",
              ref: (element: unknown) => (given = element),
            },
            "One",
          ),
        ]),
        assert: ({ at, classOf }) => {
          const column = at(col);
          expect(column.classList.contains("spec-consumer"), "class").toBe(true);
          expect(column.classList.contains(classOf({ part: "col" })), "the Grid's col").toBe(true);
          expect(column.id, "id").toBe("spec-col");
          expect(column.getAttribute("data-given"), "data-given").toBe("given");
          expect(given, "the element ref receives").toBe(column);
          expect(column.textContent, "children").toBe("One");
        },
        status: "holds",
      } satisfies GridEntry;
    })(),
    {
      id: "Grid.col.style",
      says: "a column's style takes an object, a function of the theme, and lists of either, a later one winning",
      about: "part col",
      fixture: grid(
        {},
        oneOf(
          { style: { color: salmon } },
          { style: (theme: unknown) => ({ color: theme === undefined ? "" : salmon }) },
          { style: [{ color: olive }, { color: salmon }] },
          { style: [() => ({ color: olive }), () => ({ color: salmon })] },
        ),
      ),
      assert: ({ all }) => {
        expect(
          all(col).map((column) => getComputedStyle(column).color),
          "object, function, list, list of functions",
        ).toEqual([salmon, salmon, salmon, salmon]);
      },
      status: "holds",
    },
    {
      id: "Grid.col.visibility",
      says: 'a column takes hiddenFrom="md", visibleFrom="md", lightHidden and darkHidden',
      about: "part col",
      fixture: {
        ...grid(
          {},
          oneOf(
            { hiddenFrom: "md" },
            { visibleFrom: "md" },
            { lightHidden: true },
            { darkHidden: true },
          ),
        ),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: async ({ all, atWidth }) => {
        const { md } = breakpointPixels;
        const found = () => all(col).map(hidden);
        await atWidth(md, () => expect(found(), "md").toEqual([true, false, true, false]));
        await atWidth(md - 1, () => expect(found(), "below").toEqual([false, true, true, false]));
      },
      status: "holds",
    },
    {
      id: "Grid.col.style-props",
      says: "a style prop of each group (margin, padding, colour, font, size, border, position) sets its property on the column, display included",
      about: "part col",
      fixture: grid({}, oneOf(...stylePropCases.map(([prop, value]) => ({ [prop]: value })))),
      assert: ({ all }) => {
        const found = all(col);
        for (const [index, [prop, , property, expected]] of stylePropCases.entries()) {
          expect(computed(found[index] ?? document.body, property), prop).toBe(expected);
        }
      },
      status: "holds",
    },
    {
      id: "Grid.col.data",
      says: "a column writes data-variant, data-size for a named size and not for a length, and mod given a string, a record or a list of both",
      about: "part col",
      fixture: grid(
        {},
        oneOf(
          { variant: "__test-variant", size: "__test-size" },
          { size: "5rem", mod: "test" },
          { mod: { camelCase: "v", off: false } },
          { mod: ["test", { test2: true, test3: false }] },
        ),
      ),
      assert: ({ all }) => {
        const data = all(col).map((column) =>
          column.getAttributeNames().filter((name) => name.startsWith("data-")),
        );
        expect(data, "data attributes").toEqual([
          ["data-variant", "data-size"],
          ["data-test"],
          ["data-camel-case"],
          ["data-test", "data-test2"],
        ]);
      },
      status: "holds",
    },
    {
      id: "Grid.col.styles-api",
      says: "a column's own classes, styles and vars land on it after the Grid's for col, so its own value wins",
      about: "part col",
      decision: "Q432",
      fixture: grid(
        { classes: { col: "from-the-grid" }, styles: { col: { color: olive } } },
        oneOf({
          classes: { root: "own" },
          styles: { root: { color: salmon } },
          vars: () => ({ root: { "--col-order": "3" } }),
        }),
      ),
      assert: ({ at }) => {
        const column = at(col);
        expect(column.classList.contains("from-the-grid"), "the Grid's class").toBe(true);
        expect(column.classList.contains("own"), "its own class").toBe(true);
        expect(getComputedStyle(column).color, "its own style").toBe(salmon);
        expect(computed(column, "order"), "vars").toBe("3");
      },
      status: "holds",
    },
    {
      id: "Grid.col.theme-defaults",
      says: "a theme's GridCol defaults fill the props a column leaves unset, and the column's own win",
      about: "part col",
      fixture: themed(grid({ gap: 0 }, oneOf({}, { span: 3 })), {
        GridCol: { defaultProps: { span: 6 } },
      }),
      assert: ({ at, all }) => {
        const inner = at({ part: "inner" });
        expect(
          all(col).map((column) => widthShare(inner, column)),
          "the theme's span, then its own",
        ).toEqual([0.5, 0.25]);
      },
      status: "holds",
    },
    {
      id: "Grid.col.extend-with-props",
      says: "GridCol.extend gives back the entry it is given, and GridCol.withProps gives a component whose unset props are the ones it fixes",
      about: "export Grid.Col",
      fixture: grid({}),
      assert: ({ exports }) => {
        const entry = { defaultProps: { span: 6 } };
        const { extend, withProps } = Object(exports.GridCol);
        expect(Reflect.apply(extend, undefined, [entry]), "extend").toBe(entry);
        expect(typeof Reflect.apply(withProps, undefined, [{ span: 6 }]), "withProps").toBe(
          "function",
        );
      },
      status: "holds",
    },
    {
      id: "Grid.col.static-classes",
      says: "GridCol.classes maps each part to its stable class",
      about: "export Grid.Col",
      fixture: grid({}),
      assert: ({ exports, classOf }) => {
        expect(Reflect.get(Object(exports.GridCol), "classes"), "static classes").toEqual({
          root: classOf(col),
        });
      },
      status: {
        until: "foundations 19",
        fails: "static classes: expected undefined to deeply equal",
      },
    },
  ],
};
