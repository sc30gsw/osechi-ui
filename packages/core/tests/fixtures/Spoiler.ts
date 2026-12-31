import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const spoilerFixtures = {
  Spoiler: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { showLabel: true, hideLabel: true, children: true },
    props: { showLabel: "Show more", hideLabel: "Show less", maxHeight: 4, children: "Content" },
    drawings: [{ showLabel: "Show more", hideLabel: "Show less" }],
    partsMissingFromServerMarkup: ["control"],
    elementPropsMissingFromServerMarkup: ["showLabel", "hideLabel"],
    behaviourWrites: { content: ["max-height"] },
    drawnBy: { control: "Link" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof spoilerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
