import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const tableOfContentsFixtures = {
  TableOfContents: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: {
      initialData: [
        { depth: 1, value: "Guide", id: "guide" },
        { depth: 2, value: "Install", id: "install" },
      ],
    },
    drawnBy: { control: "UnstyledButton" },
    behaviourWrites: { control: ["--toc-level"] },
    keptOff: {
      getControlProps: () => ({}),
      initialData: [],
      minDepthToOffset: 1,
      reinitializeRef: () => {},
      scrollSpyOptions: {},
      withGuideline: true,
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tableOfContentsFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
