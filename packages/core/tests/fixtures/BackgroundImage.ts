import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const src = "data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E";

export const backgroundImageFixtures = {
  BackgroundImage: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { src, children: "Content" },
    keptStyle: { "background-image": `url(${src})` },
    besideStyleProps: ["background-size", "background-position"],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof backgroundImageFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
