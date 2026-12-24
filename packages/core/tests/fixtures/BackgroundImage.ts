import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const backgroundImageFixtures = {
  BackgroundImage: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { src: "data:image/gif;base64,R0lGODlhAQABAAAAACw=", children: "Content" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof backgroundImageFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
