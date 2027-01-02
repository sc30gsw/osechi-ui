import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const library = (await import("#/dist/index.js")) as typeof Library;

const node = {
  value: "src",
  label: "src",
  children: [{ value: "src/index.ts", label: "index.ts" }],
};

export const treeFixtures = {
  FlatTreeNode: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: {
      node,
      level: 2,
      parent: null,
      hasChildren: true,
      expanded: false,
      linesPath: ["closing"],
      store: library.createTree(),
    },
    keptOff: {
      expandOnClick: true,
      expandOnSpace: true,
      checkOnSpace: true,
      selectOnClick: true,
      renderNode: () => "Node",
      flatData: [],
      parent: "src",
      expanded: true,
    },
    rendersWith: ["node", "level", "parent", "hasChildren", "expanded", "store"],
    keptStyle: { "--tree-level": "2" },
    behaviourWrites: { line: ["--tree-level"] },
  },
  Tree: {
    tag: "ul",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { data: [node], keepMounted: true },
    rendersWith: ["data"],
    behaviourWrites: { node: ["--tree-level"], label: ["--tree-level"] },
    keptOff: {
      store: library.createTree(),
      expandOnClick: true,
      checkOnSpace: true,
      selectOnClick: true,
      allowRangeSelection: true,
      withLines: true,
      labels: { dragDropInstructions: "Move" },
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof treeFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
