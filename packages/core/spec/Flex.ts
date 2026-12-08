import { expect } from "vite-plus/test";
import { computed, computedAs, unbuilt } from "#/spec/fixtures.ts";
import type { FunctionSpec, Props, Reference } from "#/spec/format.ts";
import { layoutStatuses, sharedSuite } from "#/spec/shared.ts";

const reference = {
  props: ["component", "gap", "rowGap", "columnGap", "align", "justify", "wrap", "direction"],
  parts: ["root"],
  variables: [],
  exports: [],
} as const satisfies Reference;

type Prop = (typeof reference.props)[number];

const content = "Content";

const flex = (props: Props) => unbuilt("Flex", props, content);

const properties: readonly (readonly [Prop, string, string, string])[] = [
  ["gap", "row-gap", "2rem", "32px"],
  ["rowGap", "row-gap", "1.5rem", "24px"],
  ["columnGap", "column-gap", "1.5rem", "24px"],
  ["align", "align-items", "center", "center"],
  ["justify", "justify-content", "flex-end", "flex-end"],
  ["wrap", "flex-wrap", "wrap", "wrap"],
  ["direction", "flex-direction", "column", "column"],
];

export const flexSpec: FunctionSpec<typeof reference> = {
  reference,
  entries: [
    ...sharedSuite({ component: "Flex", reference, fixture: flex, statuses: layoutStatuses }),
    ...properties.map(([prop, property, value, expected]) => ({
      says: `${prop}="${value}" sets ${property} on the root to ${expected}`,
      about: `prop ${prop}` as const,
      fixture: flex({ [prop]: value }),
      assert: ({ root }: { readonly root: HTMLElement }) => {
        expect(computed(root, "display"), "display").toBe("flex");
        expect(computed(root, property), property).toBe(computedAs(property, expected));
      },
      status: "holds" as const,
    })),
    {
      says: "rowGap and columnGap win over gap",
      about: "prop gap",
      fixture: flex({ gap: "2rem", rowGap: "1rem", columnGap: "0.5rem" }),
      assert: ({ root }) => {
        expect(computed(root, "row-gap"), "row-gap").toBe("16px");
        expect(computed(root, "column-gap"), "column-gap").toBe("8px");
      },
      status: "holds",
    },
    {
      says: 'component="section" renders the root as that element',
      about: "prop component",
      fixture: flex({ component: "section" }),
      assert: ({ root }) => {
        expect(root.localName, "component").toBe("section");
      },
      status: "holds",
    },
  ],
};
