import { expect } from "vite-plus/test";
import { computed, computedAs, fixture, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["justify", "align", "wrap", "gap", "grow", "preventGrowOverflow", "unstyled"],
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

const children = [fixture("Box", {}, "One"), fixture("Box", {}, "Two")];

const group = (props: Props) => unbuilt("Group", props, children);

export const groupSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Group", reference, fixture: group, statuses: layoutStatuses }),
    {
      says: "with no props the root is a row that starts at the left, centres its children, wraps and spaces them by the md step",
      about: "prop wrap",
      fixture: group({}),
      assert: ({ root }) => {
        expect(computed(root, "flex-direction"), "flex-direction").toBe("row");
        expect(computed(root, "justify-content"), "justify-content").toBe(
          computedAs("justify-content", "flex-start"),
        );
        expect(computed(root, "align-items"), "align-items").toBe("center");
        expect(computed(root, "flex-wrap"), "flex-wrap").toBe("wrap");
        expect(root.hasAttribute("data-grow"), "data-grow").toBe(false);
      },
      status: "holds",
    },
    {
      says: "gap given a length sets --group-gap and the space between children",
      about: "variable --group-gap",
      fixture: group({ gap: "2rem" }),
      assert: ({ root }) => {
        expect(computed(root, "--group-gap"), "--group-gap").toBe("2rem");
        expect(computed(root, "column-gap"), "column-gap").toBe("32px");
      },
      status: "holds",
    },
    {
      says: 'align="flex-end" sets --group-align and the root\'s align-items',
      about: "variable --group-align",
      fixture: group({ align: "flex-end" }),
      assert: ({ root }) => {
        expect(computed(root, "--group-align"), "--group-align").toBe(
          computedAs("--group-align", "flex-end"),
        );
        expect(computed(root, "align-items"), "align-items").toBe(
          computedAs("align-items", "flex-end"),
        );
      },
      status: { until: "Group 1", fails: "--group-align: expected '' to be" },
    },
    {
      says: 'justify="center" sets --group-justify and the root\'s justify-content',
      about: "variable --group-justify",
      fixture: group({ justify: "center" }),
      assert: ({ root }) => {
        expect(computed(root, "--group-justify"), "--group-justify").toBe("center");
        expect(computed(root, "justify-content"), "justify-content").toBe("center");
      },
      status: { until: "Group 1", fails: "--group-justify: expected '' to be" },
    },
    {
      says: 'wrap="nowrap" sets --group-wrap and the root\'s flex-wrap',
      about: "variable --group-wrap",
      fixture: group({ wrap: "nowrap" }),
      assert: ({ root }) => {
        expect(computed(root, "--group-wrap"), "--group-wrap").toBe("nowrap");
        expect(computed(root, "flex-wrap"), "flex-wrap").toBe("nowrap");
      },
      status: { until: "Group 1", fails: "--group-wrap: expected '' to be" },
    },
    {
      says: "grow writes data-grow and, with preventGrowOverflow, keeps each of n children to (100% + gap) / n - gap through --group-child-width",
      about: "variable --group-child-width",
      fixture: group({ grow: true, gap: "1rem" }),
      assert: ({ root }) => {
        expect(root.getAttribute("data-grow"), "data-grow").toBe("true");
        expect(computed(root, "--group-child-width"), "--group-child-width").toContain("/ 2");
        const [first] = root.children;
        expect(
          first === undefined ? "" : computed(first as HTMLElement, "flex-grow"),
          "flex-grow",
        ).toBe("1");
      },
      status: "holds",
    },
    {
      says: "grow makes every child grow",
      about: "prop grow",
      fixture: group({ grow: true }),
      assert: ({ root }) => {
        const grown = [...root.children].map((child) =>
          computed(child as HTMLElement, "flex-grow"),
        );
        expect(grown, "flex-grow of the children").toEqual(["1", "1"]);
      },
      status: "holds",
    },
    {
      says: "preventGrowOverflow={false} lets a growing child take more than its share",
      about: "prop preventGrowOverflow",
      fixture: group({ grow: true, preventGrowOverflow: false }),
      assert: ({ root }) => {
        const [first] = root.children;
        expect(
          first === undefined ? "" : computed(first as HTMLElement, "max-width"),
          "max-width",
        ).toBe("none");
      },
      status: "holds",
    },
    {
      says: 'gap="xl" spaces the children by the xl step, wider than md',
      about: "prop gap",
      fixture: group({ gap: "xl" }),
      assert: ({ root, update }) => {
        const xl = Number.parseFloat(computed(root, "column-gap"));
        update({ gap: "md" });
        expect(Number.parseFloat(computed(root, "column-gap")), "md against xl").toBeLessThan(xl);
      },
      status: "holds",
    },
    {
      says: "justify, align and wrap given together set the root's layout",
      about: "prop justify",
      fixture: group({ justify: "space-between", align: "stretch", wrap: "wrap-reverse" }),
      assert: ({ root }) => {
        expect(computed(root, "justify-content"), "justify-content").toBe("space-between");
        expect(computed(root, "align-items"), "align-items").toBe("stretch");
        expect(computed(root, "flex-wrap"), "flex-wrap").toBe("wrap-reverse");
      },
      status: "holds",
    },
    {
      says: 'align="baseline" lines the children up by their text',
      about: "prop align",
      fixture: group({ align: "baseline" }),
      assert: ({ root }) => {
        expect(computed(root, "align-items"), "align-items").toBe("baseline");
      },
      status: "holds",
    },
    {
      id: "Group.unstyled.keeps-props",
      says: "with unstyled, align, justify and wrap still set the root's layout and gap still sets --group-gap, and the root is no flex container",
      about: "prop unstyled",
      fixture: group({
        unstyled: true,
        gap: "2rem",
        align: "end",
        justify: "center",
        wrap: "nowrap",
      }),
      assert: ({ root }) => {
        expect(computed(root, "align-items"), "align").toBe("end");
        expect(computed(root, "justify-content"), "justify").toBe("center");
        expect(computed(root, "flex-wrap"), "wrap").toBe("nowrap");
        expect(computed(root, "--group-gap"), "gap").toBe("2rem");
        expect(computed(root, "display"), "display").toBe("block");
      },
      status: "holds",
    },
  ],
};
