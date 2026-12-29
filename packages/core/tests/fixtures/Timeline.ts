import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const timelineFixtures = {
  Timeline: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { active: 0, children: undefined },
    standalone: true,
  },
  TimelineItem: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { bullet: true, children: true, opposite: true, title: true },
    props: { bullet: "1", children: "At nine", opposite: "Monday", title: "Ordered" },
    carrier: "Timeline",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof timelineFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
