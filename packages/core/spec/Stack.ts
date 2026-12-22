import { expect } from "vite-plus/test";
import { computed, computedAs, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["gap", "align", "justify", "unstyled"],
  parts: ["root"],
  variables: ["--stack-gap", "--stack-align", "--stack-justify"],
  exports: [],
  polymorphic: false,
} as const satisfies Reference;

const stack = (props: Props) => unbuilt("Stack", props, "Content");

export const stackSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Stack", reference, fixture: stack, statuses: layoutStatuses }),
    {
      says: "the root is a column flex layout that stretches its children, starts at the top and spaces them by the md step",
      about: "prop gap",
      fixture: stack({}),
      assert: ({ root, update }) => {
        expect(computed(root, "flex-direction"), "flex-direction").toBe("column");
        expect(computed(root, "align-items"), "align-items").toBe("stretch");
        expect(computed(root, "justify-content"), "justify-content").toBe(
          computedAs("justify-content", "flex-start"),
        );
        const md = computed(root, "row-gap");
        update({ gap: "md" });
        expect(computed(root, "row-gap"), "gap md").toBe(md);
      },
      status: "holds",
    },
    {
      says: "gap given a length or a number of pixels sets --stack-gap and the space between children",
      about: "variable --stack-gap",
      fixture: stack({ gap: "2rem" }),
      assert: ({ root, update }) => {
        expect(computed(root, "--stack-gap"), "--stack-gap").toBe("2rem");
        expect(computed(root, "row-gap"), "row-gap").toBe("32px");
        update({ gap: 8 });
        expect(computed(root, "row-gap"), "gap of a number").toBe("8px");
      },
      status: { until: "Stack 1", fails: "--stack-gap: expected '' to be" },
    },
    {
      says: 'align="center" sets --stack-align and the root\'s align-items',
      about: "variable --stack-align",
      fixture: stack({ align: "center" }),
      assert: ({ root }) => {
        expect(computed(root, "--stack-align"), "--stack-align").toBe("center");
        expect(computed(root, "align-items"), "align-items").toBe("center");
      },
      status: { until: "Stack 1", fails: "--stack-align: expected '' to be" },
    },
    {
      says: 'justify="flex-end" sets --stack-justify and the root\'s justify-content',
      about: "variable --stack-justify",
      fixture: stack({ justify: "flex-end" }),
      assert: ({ root }) => {
        expect(computed(root, "--stack-justify"), "--stack-justify").toBe(
          computedAs("--stack-justify", "flex-end"),
        );
        expect(computed(root, "justify-content"), "justify-content").toBe(
          computedAs("justify-content", "flex-end"),
        );
      },
      status: { until: "Stack 1", fails: "--stack-justify: expected '' to be" },
    },
    {
      says: "align and justify given values set the root's alignment",
      about: "prop align",
      fixture: stack({ align: "flex-start", justify: "center" }),
      assert: ({ root }) => {
        expect(computed(root, "align-items"), "align-items").toBe(
          computedAs("align-items", "flex-start"),
        );
        expect(computed(root, "justify-content"), "justify-content").toBe("center");
      },
      status: "holds",
    },
    {
      says: 'justify="space-between" spreads the children over the root\'s height',
      about: "prop justify",
      fixture: stack({ justify: "space-between" }),
      assert: ({ root }) => {
        expect(computed(root, "justify-content"), "justify-content").toBe("space-between");
      },
      status: "holds",
    },
    {
      id: "Stack.unstyled.keeps-props",
      says: "with unstyled, gap, align and justify still set the root's layout, and the root is no flex container",
      about: "prop unstyled",
      fixture: stack({ unstyled: true, gap: "2rem", align: "center", justify: "space-between" }),
      assert: ({ root }) => {
        expect(computed(root, "row-gap"), "gap").toBe("32px");
        expect(computed(root, "align-items"), "align").toBe("center");
        expect(computed(root, "justify-content"), "justify").toBe("space-between");
        expect(computed(root, "display"), "display").toBe("block");
      },
      status: "holds",
    },
  ],
};
