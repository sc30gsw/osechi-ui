import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const skeletonFixtures = {
  Skeleton: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { animate: true, circle: true, radius: "md", visible: true, width: 10 },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof skeletonFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
