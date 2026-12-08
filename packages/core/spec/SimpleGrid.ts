import { expect } from "vite-plus/test";
import { computed, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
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

const cells = [fixture("Box", {}, "One"), fixture("Box", {}, "Two"), fixture("Box", {}, "Three")];

const grid = (props: Props) => unbuilt("SimpleGrid", props, cells);

function columnsOf(root: HTMLElement): number {
  return computed(root, "grid-template-columns").split(" ").length;
}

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
      says: "cols={3} lays the children out in three columns through --sg-cols, one being the default",
      about: "variable --sg-cols",
      fixture: grid({}),
      assert: ({ root, update }) => {
        expect(columnsOf(root), "default columns").toBe(1);
        update({ cols: 3 });
        expect(computed(root, "--sg-cols"), "--sg-cols").toBe("3");
        expect(columnsOf(root), "columns").toBe(3);
      },
      status: "holds",
    },
    {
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
      says: "spacing given a step of the spacing scale spaces the columns by it",
      about: "prop spacing",
      fixture: grid({ spacing: "xl" }),
      assert: ({ root, update }) => {
        const xl = Number.parseFloat(computed(root, "column-gap"));
        update({ spacing: "xs" });
        expect(Number.parseFloat(computed(root, "column-gap")), "xs against xl").toBeLessThan(xl);
      },
      status: "holds",
    },
    {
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
      says: "verticalSpacing given a step of the spacing scale spaces the rows by it",
      about: "prop verticalSpacing",
      fixture: grid({ verticalSpacing: "xl" }),
      assert: ({ root, update }) => {
        const xl = Number.parseFloat(computed(root, "row-gap"));
        update({ verticalSpacing: "xs" });
        expect(Number.parseFloat(computed(root, "row-gap")), "xs against xl").toBeLessThan(xl);
      },
      status: "holds",
    },
    {
      says: 'type="container" renders the root inside a container part that the root\'s widths are keyed by',
      about: "prop type",
      fixture: grid({ type: "container", cols: { base: 1, xs: 3 } }),
      assert: ({ parts }) => {
        expect(parts(), "parts").toEqual(["container", "root"]);
      },
      status: "holds",
    },
    {
      says: "with type container, the container part is an inline-size query container around the root",
      about: "part container",
      fixture: grid({ type: "container" }),
      assert: ({ root, at }) => {
        expect(computed(at({ part: "container" }), "container-type"), "container-type").toBe(
          "inline-size",
        );
        const container = at({ part: "container" });
        expect(container.contains(root) && container !== root, "the root inside it").toBe(true);
      },
      status: "holds",
    },
    {
      says: "minColWidth sets --sg-min-col-width and fills the row with columns at least that wide, ignoring cols",
      about: "variable --sg-min-col-width",
      fixture: grid({ minColWidth: "10rem", cols: 1 }),
      assert: ({ root }) => {
        expect(computed(root, "--sg-min-col-width"), "--sg-min-col-width").toBe("10rem");
        expect(root.getAttribute("data-auto-cols"), "data-auto-cols").toBe("auto-fill");
      },
      status: "holds",
    },
    {
      says: "minColWidth with a number of pixels takes it in rem",
      about: "prop minColWidth",
      fixture: grid({ minColWidth: 160 }),
      assert: ({ root }) => {
        expect(computed(root, "--sg-min-col-width"), "--sg-min-col-width").toBe("10rem");
      },
      status: "holds",
    },
    {
      says: 'autoFlow="auto-fit" with minColWidth writes data-auto-cols="auto-fit"',
      about: "prop autoFlow",
      fixture: grid({ minColWidth: "10rem", autoFlow: "auto-fit" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-auto-cols"), "data-auto-cols").toBe("auto-fit");
      },
      status: "holds",
    },
    {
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
