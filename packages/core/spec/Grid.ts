import { expect } from "vite-plus/test";
import { computed, computedAs, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { Children, FunctionSpec, Props, Reference } from "#/spec/format.ts";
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

const col = { of: "GridCol", part: "root" } as const;

const grid = (props: Props, cols: Children = [fixture("GridCol", {}, "One")]) =>
  unbuilt("Grid", props, cols);

const columns = (props: Props, gridProps: Props = {}) =>
  grid({ gap: "0rem", ...gridProps }, [unbuilt("GridCol", props, "One")]);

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
      statuses: { ...layoutStatuses, parts: "step 2" },
    }),
    {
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
      says: "gap given a step of the spacing scale spaces the columns by it",
      about: "prop gap",
      fixture: grid({ gap: "xl" }),
      assert: ({ at, update }) => {
        const xl = Number.parseFloat(computed(at({ part: "inner" }), "column-gap"));
        update({ gap: "xs" });
        expect(Number.parseFloat(computed(at({ part: "inner" }), "column-gap")), "xs").toBeLessThan(
          xl,
        );
      },
      status: "holds",
    },
    {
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
      says: "rowGap given a number of pixels takes it in rem",
      about: "prop rowGap",
      fixture: grid({ rowGap: 8 }),
      assert: ({ at }) => {
        expect(computed(at({ part: "inner" }), "row-gap"), "row-gap").toBe("8px");
      },
      status: "holds",
    },
    {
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
      says: "columnGap given a number of pixels takes it in rem",
      about: "prop columnGap",
      fixture: grid({ columnGap: 8 }),
      assert: ({ at }) => {
        expect(computed(at({ part: "inner" }), "column-gap"), "column-gap").toBe("8px");
      },
      status: "holds",
    },
    {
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
      says: 'overflow="auto" scrolls the root',
      about: "prop overflow",
      fixture: grid({ overflow: "auto" }),
      assert: ({ root }) => {
        expect(computed(root, "overflow"), "overflow").toBe("auto");
      },
      status: "holds",
    },
    {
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
      says: "grow makes every column of a row grow to fill it",
      about: "prop grow",
      fixture: columns({ span: 3 }, { grow: true }),
      assert: ({ at }) => {
        expect(widthShare(at({ part: "inner" }), at(col)), "a grown column").toBe(1);
      },
      status: "holds",
    },
    {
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
      says: "with media queries no container part renders",
      about: "part container",
      fixture: grid({}),
      assert: ({ parts }) => {
        expect(parts(), "parts").toEqual(["inner", "root"]);
      },
      status: "holds",
    },
    {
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
  ],
};
