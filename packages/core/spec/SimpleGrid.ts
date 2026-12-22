import { expect } from "vite-plus/test";
import { computed, fixture, testColours, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionEntry, FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["cols", "spacing", "verticalSpacing", "type", "minColWidth", "autoFlow", "autoRows"],
  parts: ["root", "container"],
  variables: [
    "--sg-cols",
    "--sg-spacing-x",
    "--sg-spacing-y",
    "--sg-min-col-width",
    "--sg-auto-rows",
  ],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

type SimpleGridEntry = FunctionEntry<typeof reference>;

const { salmon, olive } = testColours;

const cells = [fixture("Box", {}, "One"), fixture("Box", {}, "Two"), fixture("Box", {}, "Three")];

const sixCells = [...cells, ...cells];

const grid = (props: Props) => unbuilt("SimpleGrid", props, cells);

const inBox = (width: number, props: Props, children = sixCells) =>
  fixture("Box", { w: width }, [unbuilt("SimpleGrid", props, children)]);

const breakpointPixels = { xs: 576, sm: 768, md: 992, lg: 1200, xl: 1408 } as const;

const steps = ["xs", "sm", "md", "lg", "xl"] as const;

const hidden = (root: HTMLElement) => getComputedStyle(root).display === "none";

function columnsOf(root: HTMLElement): number {
  return computed(root, "grid-template-columns").split(" ").length;
}

const gaps = (root: HTMLElement) => ({
  column: computed(root, "column-gap"),
  row: computed(root, "row-gap"),
});

const ofGrid = { of: "SimpleGrid", part: "root" } as const;

export const simpleGridSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({
      component: "SimpleGrid",
      reference,
      fixture: (props) => grid({ type: "container", ...props }),
      statuses: layoutStatuses,
    }),
    {
      id: "SimpleGrid.root.class",
      says: 'with type="container", class lands on the root beside its part\'s class, and not on the container part',
      about: "every part",
      fixture: grid({ type: "container", class: "spec-consumer" }),
      assert: ({ root, at, classOf }) => {
        expect(root.classList.contains("spec-consumer"), "the root").toBe(true);
        expect(root.classList.contains(classOf({ part: "root" })), "the part's class").toBe(true);
        expect(at({ part: "container" }).classList.contains("spec-consumer"), "container").toBe(
          false,
        );
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.root.others",
      says: 'with type="container", an attribute SimpleGrid does not read, such as data-given or aria-label, lands on the root and not on the container part',
      about: "every part",
      fixture: grid({ type: "container", "data-given": "given", "aria-label": "label" }),
      assert: ({ root, at }) => {
        expect(root.getAttribute("data-given"), "data-given").toBe("given");
        expect(root.getAttribute("aria-label"), "aria-label").toBe("label");
        expect(at({ part: "container" }).hasAttribute("data-given"), "container").toBe(false);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.root.id",
      says: 'id="spec-grid" lands on the root',
      about: "every part",
      fixture: grid({ type: "container", id: "spec-grid" }),
      assert: ({ root }) => {
        expect(root.id, "id").toBe("spec-grid");
      },
      status: "holds",
    },
    (() => {
      let given: unknown;
      return {
        id: "SimpleGrid.root.ref",
        says: 'with type="container", ref receives the root, not the container part',
        about: "every part",
        fixture: grid({ type: "container", ref: (element: unknown) => (given = element) }),
        assert: ({ root }) => {
          expect(given, "the element ref receives").toBe(root);
        },
        status: "holds",
      } satisfies SimpleGridEntry;
    })(),
    {
      id: "SimpleGrid.root.children",
      says: "children render inside the root, one grid item each",
      about: "every part",
      fixture: grid({ type: "container" }),
      assert: ({ root }) => {
        expect(root.children.length, "grid items").toBe(cells.length);
        expect(root.textContent, "children").toBe("OneTwoThree");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.style.object",
      says: "style given an object puts its declarations on the root",
      about: "every part",
      fixture: grid({ type: "container", style: { "outline-color": salmon } }),
      assert: ({ root }) => {
        expect(getComputedStyle(root).outlineColor, "style").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.style.list-of-functions",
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
      id: "SimpleGrid.visibility.hidden-from",
      says: 'hiddenFrom="md" hides the root at and above md and shows it below',
      about: "every part",
      fixture: grid({ hiddenFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), `at ${md}px`).toBe(true));
        await atWidth(md - 1, () => expect(hidden(root), `below ${md}px`).toBe(false));
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.visibility.visible-from",
      says: 'visibleFrom="md" shows the root at and above md and hides it below',
      about: "every part",
      fixture: grid({ visibleFrom: "md" }),
      assert: async ({ root, atWidth }) => {
        const { md } = breakpointPixels;
        await atWidth(md, () => expect(hidden(root), `at ${md}px`).toBe(false));
        await atWidth(md - 1, () => expect(hidden(root), `below ${md}px`).toBe(true));
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.visibility.light-hidden",
      says: "in the light scheme lightHidden hides the root and lightHidden={false} shows it",
      about: "every part",
      fixture: {
        ...grid({ lightHidden: true }),
        provider: { props: { defaultColorScheme: "light" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "lightHidden").toBe(true);
        update({ lightHidden: false });
        expect(hidden(root), "lightHidden={false}").toBe(false);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.visibility.dark-hidden",
      says: "in the dark scheme darkHidden hides the root and darkHidden={false} shows it",
      about: "every part",
      fixture: {
        ...grid({ darkHidden: true }),
        provider: { props: { defaultColorScheme: "dark" } },
      },
      assert: ({ root, update }) => {
        expect(hidden(root), "darkHidden").toBe(true);
        update({ darkHidden: false });
        expect(hidden(root), "darkHidden={false}").toBe(false);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.style-props.root",
      says: 'with type="container", a style prop of each group (margin, padding, colour, font, size, border, position) sets its property on the root, display included',
      about: "every part",
      fixture: grid({ type: "container" }),
      assert: ({ root, update }) => {
        const props = [
          ["m", 1, "margin-top", "1px"],
          ["p", 2, "padding-top", "2px"],
          ["c", salmon, "color", salmon],
          ["bg", olive, "background-color", olive],
          ["opacity", 0.5, "opacity", "0.5"],
          ["ff", "Georgia, serif", "font-family", "Georgia, serif"],
          ["fz", 20, "font-size", "20px"],
          ["w", 100, "width", "100px"],
          ["h", 50, "height", "50px"],
          ["bd", `3px solid ${salmon}`, "border-top-width", "3px"],
          ["pos", "relative", "position", "relative"],
          ["display", "block", "display", "block"],
        ] as const;
        for (const [prop, value, property, expected] of props) {
          update({ [prop]: value });
          expect(computed(root, property), prop).toBe(expected);
          update({ [prop]: undefined });
        }
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.mod.forms",
      says: "mod given a string writes that data attribute, and given a record writes each key with a value as one, on the root",
      about: "every part",
      fixture: grid({ type: "container", mod: "test" }),
      assert: ({ root, update, at }) => {
        expect(root.hasAttribute("data-test"), "a string").toBe(true);
        update({ mod: { "data-a": "x", camelCase: "v", off: false } });
        expect(root.getAttribute("data-a"), "data-a").toBe("x");
        expect(root.getAttribute("data-camel-case"), "camelCase").toBe("v");
        expect(root.hasAttribute("data-off"), "false").toBe(false);
        expect(at({ part: "container" }).hasAttribute("data-a"), "container").toBe(false);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.classes.object",
      says: "classes given an object puts each class on the part it names, root and container",
      about: "every part",
      decision: "Q432",
      fixture: grid({
        type: "container",
        classes: { root: "spec-root", container: "spec-container" },
      }),
      assert: ({ root, at }) => {
        expect(root.classList.contains("spec-root"), "root").toBe(true);
        expect(at({ part: "container" }).classList.contains("spec-container"), "container").toBe(
          true,
        );
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.styles.object",
      says: "styles given an object puts each part's declarations on that part, root and container",
      about: "every part",
      fixture: grid({
        type: "container",
        styles: { root: { "outline-color": salmon }, container: { "outline-color": olive } },
      }),
      assert: ({ root, at }) => {
        expect(getComputedStyle(root).outlineColor, "root").toBe(salmon);
        expect(getComputedStyle(at({ part: "container" })).outlineColor, "container").toBe(olive);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.theme.functions",
      says: "a theme's components classes and styles given as functions reach the parts",
      about: "every part",
      fixture: {
        ...grid({ type: "container" }),
        provider: {
          unbuilt: {
            theme: {
              components: {
                SimpleGrid: {
                  classes: () => ({
                    root: "from-the-theme-root",
                    container: "from-the-theme-container",
                  }),
                  styles: () => ({ root: { "outline-color": salmon } }),
                },
              },
            },
          },
        },
      },
      assert: ({ root, at }) => {
        expect(root.classList.contains("from-the-theme-root"), "classes.root").toBe(true);
        expect(
          at({ part: "container" }).classList.contains("from-the-theme-container"),
          "classes.container",
        ).toBe(true);
        expect(getComputedStyle(root).outlineColor, "styles.root").toBe(salmon);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.unstyled.look",
      says: "unstyled drops the grid from the root and the query container from the container part, and keeps both parts' stable classes",
      about: "every part",
      fixture: grid({ type: "container", unstyled: true }),
      assert: ({ root, at, classOf }) => {
        expect(computed(root, "display"), "display").toBe("block");
        expect(computed(at({ part: "container" }), "container-type"), "container-type").toBe(
          "normal",
        );
        expect(root.classList.contains(classOf({ part: "root" })), "stable class").toBe(true);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.cols.default",
      says: "with no cols the children stack in one column",
      about: "prop cols",
      fixture: grid({}),
      assert: ({ root }) => {
        expect(columnsOf(root), "columns").toBe(1);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.cols.count",
      says: "cols={3} lays the children out in three columns through --sg-cols",
      about: "variable --sg-cols",
      fixture: grid({}),
      assert: ({ root, update }) => {
        update({ cols: 3 });
        expect(computed(root, "--sg-cols"), "--sg-cols").toBe("3");
        expect(columnsOf(root), "columns").toBe(3);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.cols.equal",
      says: "cols={2} lays the children out in two equal columns",
      about: "prop cols",
      fixture: grid({ cols: 2, spacing: "0rem" }),
      assert: ({ root }) => {
        const [first, second] = computed(root, "grid-template-columns").split(" ");
        expect(first, "two equal columns").toBe(second);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.cols.responsive",
      says: "cols={{ base: 1, sm: 2, lg: 4 }} gives one column below sm, two from sm and four from lg, by the viewport's width",
      about: "prop cols",
      fixture: unbuilt("SimpleGrid", { cols: { base: 1, sm: 2, lg: 4 } }, sixCells),
      assert: async ({ root, atWidth }) => {
        const { sm, lg } = breakpointPixels;
        await atWidth(sm - 1, () => expect(columnsOf(root), "below sm").toBe(1));
        await atWidth(sm, () => expect(columnsOf(root), "sm").toBe(2));
        await atWidth(lg - 1, () => expect(columnsOf(root), "below lg").toBe(2));
        await atWidth(lg, () => expect(columnsOf(root), "lg").toBe(4));
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.spacing.default",
      says: 'with no spacing the columns and the rows are spaced as spacing="md" spaces them',
      about: "prop spacing",
      fixture: grid({ cols: 2 }),
      assert: ({ root, update }) => {
        const unset = gaps(root);
        update({ spacing: "md" });
        expect(unset, "no spacing against md").toEqual(gaps(root));
        expect(unset.column, "a gap").not.toBe("0px");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.spacing.length",
      says: "spacing sets --sg-spacing-x and the column gap, and the row gap too unless verticalSpacing is given",
      about: "variable --sg-spacing-x",
      fixture: grid({ spacing: "2rem" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--sg-spacing-x"), "--sg-spacing-x").toBe("2rem");
        expect(computed(root, "column-gap"), "column-gap").toBe("32px");
        expect(computed(root, "row-gap"), "row-gap").toBe("32px");
        update({ verticalSpacing: "1rem" });
        expect(computed(root, "row-gap"), "verticalSpacing").toBe("16px");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.spacing.steps",
      says: "spacing given each step of the spacing scale, xs to xl, spaces the columns and the rows alike, each step wider than the one before",
      about: "prop spacing",
      fixture: grid({ cols: 2 }),
      assert: ({ root, update }) => {
        const widths = steps.map((step) => {
          update({ spacing: step });
          const { column, row } = gaps(root);
          expect(row, `${step}: the rows as the columns`).toBe(column);
          return Number.parseFloat(column);
        });
        expect(widths, "xs to xl").toEqual(widths.toSorted((a, b) => a - b));
        expect(new Set(widths).size, "distinct steps").toBe(steps.length);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.spacing.number",
      says: "spacing={24} spaces the columns by 24 pixels, written in rem",
      about: "prop spacing",
      fixture: grid({ cols: 2, spacing: 24 }),
      assert: ({ root }) => {
        expect(computed(root, "--sg-spacing-x"), "--sg-spacing-x").toBe("1.5rem");
        expect(gaps(root), "gaps").toEqual({ column: "24px", row: "24px" });
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.spacing.responsive",
      says: 'spacing={{ base: "xs", md: "xl" }} spaces the columns and the rows as spacing="xs" below md and as spacing="xl" from md',
      about: "prop spacing",
      fixture: fixture("Box", {}, [
        unbuilt("SimpleGrid", { cols: 2, spacing: { base: "xs", md: "xl" } }, cells),
        unbuilt("SimpleGrid", { cols: 2, spacing: "xs" }, cells),
        unbuilt("SimpleGrid", { cols: 2, spacing: "xl" }, cells),
      ]),
      assert: async ({ all, atWidth }) => {
        const { md } = breakpointPixels;
        const grids = all(ofGrid);
        expect(grids.length, "grids").toBe(3);
        const [responsive, xs, xl] = grids.map((root) => () => gaps(root));
        await atWidth(md - 1, () => expect(responsive?.(), "below md").toEqual(xs?.()));
        await atWidth(md, () => expect(responsive?.(), "md").toEqual(xl?.()));
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.vertical-spacing.length",
      says: "verticalSpacing sets --sg-spacing-y and the row gap",
      about: "variable --sg-spacing-y",
      fixture: grid({ verticalSpacing: "1.5rem" }),
      assert: ({ root }) => {
        expect(computed(root, "--sg-spacing-y"), "--sg-spacing-y").toBe("1.5rem");
        expect(computed(root, "row-gap"), "row-gap").toBe("24px");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.vertical-spacing.steps",
      says: "verticalSpacing given each step of the spacing scale, xs to xl, spaces the rows as spacing would by that step, and leaves the columns at spacing's",
      about: "prop verticalSpacing",
      fixture: grid({ cols: 2 }),
      assert: ({ root, update }) => {
        update({ spacing: "md" });
        const md = gaps(root).column;
        for (const step of steps) {
          update({ spacing: step, verticalSpacing: undefined });
          const byStep = gaps(root).column;
          update({ spacing: "md", verticalSpacing: step });
          expect(gaps(root), step).toEqual({ column: md, row: byStep });
        }
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.vertical-spacing.responsive",
      says: 'verticalSpacing={{ base: "lg", lg: "xs" }} spaces the rows as lg below lg and as xs from lg, the columns staying at spacing\'s',
      about: "prop verticalSpacing",
      fixture: fixture("Box", {}, [
        unbuilt("SimpleGrid", { cols: 2, verticalSpacing: { base: "lg", lg: "xs" } }, cells),
        unbuilt("SimpleGrid", { cols: 2, spacing: "lg" }, cells),
        unbuilt("SimpleGrid", { cols: 2, spacing: "xs" }, cells),
        unbuilt("SimpleGrid", { cols: 2 }, cells),
      ]),
      assert: async ({ all, atWidth }) => {
        const { lg } = breakpointPixels;
        const grids = all(ofGrid);
        expect(grids.length, "grids").toBe(4);
        const [responsive, byLg, byXs, bySpacing] = grids;
        const expected = (step: HTMLElement | undefined) => ({
          column: bySpacing && gaps(bySpacing).column,
          row: step && gaps(step).row,
        });
        await atWidth(lg - 1, () =>
          expect(responsive && gaps(responsive), "below lg").toEqual(expected(byLg)),
        );
        await atWidth(lg, () =>
          expect(responsive && gaps(responsive), "lg").toEqual(expected(byXs)),
        );
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.media",
      says: "with no type, cols keyed by breakpoints follow the viewport's width, not the grid's, and there is no container part",
      about: "prop type",
      fixture: inBox(300, { cols: { base: 1, sm: 2 } }),
      assert: async ({ at, parts, atWidth }) => {
        const { sm } = breakpointPixels;
        expect(parts("SimpleGrid"), "parts").toEqual(["root"]);
        await atWidth(sm, () => expect(columnsOf(at(ofGrid)), "a narrow grid at sm").toBe(2));
        await atWidth(sm - 1, () => expect(columnsOf(at(ofGrid)), "below sm").toBe(1));
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.container-part",
      says: 'type="container" renders the root inside a container part',
      about: "part container",
      fixture: grid({ type: "container", cols: { base: 1, xs: 3 } }),
      assert: ({ root, at, parts }) => {
        expect(parts(), "parts").toEqual(["container", "root"]);
        expect(root.parentElement, "the root's parent").toBe(at({ part: "container" }));
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.container-query",
      says: "with type container, the container part is an inline-size query container",
      about: "prop type",
      fixture: grid({ type: "container" }),
      assert: ({ at }) => {
        expect(computed(at({ part: "container" }), "container-type"), "container-type").toBe(
          "inline-size",
        );
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.container-name",
      says: "with type container, the container part is a query container named simple-grid, so a consumer's styles can query it by name",
      about: "part container",
      fixture: grid({ type: "container" }),
      assert: ({ at }) => {
        expect(computed(at({ part: "container" }), "container-name"), "container-name").toBe(
          "simple-grid",
        );
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.container-widths",
      says: "with type container, values keyed by widths apply from that width of the grid's container, whatever the viewport, in the order of their widths",
      about: "prop type",
      fixture: inBox(400, {
        type: "container",
        cols: { base: 1, "40rem": 4, "30rem": 3 },
        spacing: { base: 0, "40rem": "2rem" },
      }),
      assert: async ({ at, update, atWidth }) => {
        const root = () => at(ofGrid);
        await atWidth(1500, () => {
          expect(columnsOf(root()), "400 pixels wide").toBe(1);
          expect(gaps(root()).column, "gap at 400 pixels").toBe("0px");
        });
        update({ w: 500 });
        expect(columnsOf(root()), "500 pixels wide").toBe(3);
        expect(gaps(root()).column, "gap at 500 pixels").toBe("0px");
        update({ w: 700 });
        expect(columnsOf(root()), "700 pixels wide").toBe(4);
        expect(gaps(root()).column, "gap at 700 pixels").toBe("32px");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.container-widths-spacing",
      says: "with type container, spacing keyed by widths follows the grid's container when no other prop is keyed",
      about: "prop spacing",
      fixture: inBox(500, {
        type: "container",
        cols: 2,
        spacing: { base: 0, "40rem": "2rem" },
      }),
      assert: ({ at, update }) => {
        expect(gaps(at(ofGrid)), "500 pixels wide").toEqual({ column: "0px", row: "0px" });
        update({ w: 700 });
        expect(gaps(at(ofGrid)), "700 pixels wide").toEqual({ column: "32px", row: "32px" });
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.container-widths-vertical-spacing",
      says: "with type container, verticalSpacing keyed by widths follows the grid's container when no other prop is keyed",
      about: "prop verticalSpacing",
      fixture: inBox(500, {
        type: "container",
        cols: 2,
        spacing: "1rem",
        verticalSpacing: { base: 0, "40rem": "2rem" },
      }),
      assert: ({ at, update }) => {
        expect(gaps(at(ofGrid)), "500 pixels wide").toEqual({ column: "16px", row: "0px" });
        update({ w: 700 });
        expect(gaps(at(ofGrid)), "700 pixels wide").toEqual({ column: "16px", row: "32px" });
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.type.container-breakpoints",
      says: "with type container, a value keyed by a breakpoint applies once the grid's container is that breakpoint's width",
      about: "prop type",
      decision: "Q48",
      fixture: inBox(700, { type: "container", cols: { base: 1, sm: 2 } }),
      assert: ({ at, update }) => {
        expect(columnsOf(at(ofGrid)), "700 pixels wide").toBe(1);
        update({ w: breakpointPixels.sm });
        expect(columnsOf(at(ofGrid)), "sm wide").toBe(2);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.min-col-width.length",
      says: 'minColWidth sets --sg-min-col-width and writes data-auto-cols="auto-fill"',
      about: "variable --sg-min-col-width",
      fixture: grid({ minColWidth: "10rem", cols: 1 }),
      assert: ({ root }) => {
        expect(computed(root, "--sg-min-col-width"), "--sg-min-col-width").toBe("10rem");
        expect(root.getAttribute("data-auto-cols"), "data-auto-cols").toBe("auto-fill");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.min-col-width.number",
      says: "minColWidth with a number of pixels takes it in rem",
      about: "prop minColWidth",
      fixture: grid({ minColWidth: 160 }),
      assert: ({ root }) => {
        expect(computed(root, "--sg-min-col-width"), "--sg-min-col-width").toBe("10rem");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.min-col-width.fills",
      says: "minColWidth fits as many columns of at least that width as the grid holds, and ignores cols, a responsive one included",
      about: "prop minColWidth",
      fixture: inBox(650, { minColWidth: "200px", spacing: "1rem", cols: { base: 1, sm: 5 } }),
      assert: async ({ at, atWidth }) => {
        await atWidth(breakpointPixels.lg, () =>
          expect(columnsOf(at(ofGrid)), "650 pixels wide").toBe(3),
        );
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.auto-flow.fit",
      says: 'autoFlow="auto-fit" with minColWidth writes data-auto-cols="auto-fit" and stretches the items over the empty columns, where auto-fill keeps them',
      about: "prop autoFlow",
      fixture: fixture("Box", { w: 600 }, [
        unbuilt("SimpleGrid", { minColWidth: "100px", spacing: 0, autoFlow: "auto-fit" }, [
          fixture("Box", {}, "One"),
        ]),
        unbuilt("SimpleGrid", { minColWidth: "100px", spacing: 0 }, [fixture("Box", {}, "One")]),
      ]),
      assert: ({ all }) => {
        const [fit, fill] = all(ofGrid);
        const widthOfItem = (root: HTMLElement | undefined) =>
          root?.firstElementChild?.getBoundingClientRect().width;
        expect(fit?.getAttribute("data-auto-cols"), "data-auto-cols").toBe("auto-fit");
        expect(fill?.getAttribute("data-auto-cols"), "the default").toBe("auto-fill");
        expect(widthOfItem(fit), "auto-fit").toBe(600);
        expect(widthOfItem(fill), "auto-fill").toBe(100);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.auto-flow.without-min-col-width",
      says: 'autoFlow="auto-fit" without minColWidth writes no data-auto-cols and leaves cols to set the columns',
      about: "prop autoFlow",
      fixture: grid({ autoFlow: "auto-fit", cols: 2 }),
      assert: ({ root }) => {
        expect(root.hasAttribute("data-auto-cols"), "data-auto-cols").toBe(false);
        expect(columnsOf(root), "columns").toBe(2);
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.auto-rows.length",
      says: 'autoRows="5rem" sets --sg-auto-rows and the height of each row',
      about: "variable --sg-auto-rows",
      fixture: grid({ autoRows: "5rem" }),
      assert: ({ root }) => {
        expect(computed(root, "--sg-auto-rows"), "--sg-auto-rows").toBe("5rem");
        expect(computed(root, "grid-auto-rows"), "grid-auto-rows").toBe("80px");
      },
      status: "holds",
    },
    {
      id: "SimpleGrid.auto-rows.default",
      says: "with no autoRows each row is as tall as its content",
      about: "prop autoRows",
      fixture: grid({}),
      assert: ({ root }) => {
        expect(computed(root, "grid-auto-rows"), "grid-auto-rows").toBe("auto");
      },
      status: "holds",
    },
  ],
};
