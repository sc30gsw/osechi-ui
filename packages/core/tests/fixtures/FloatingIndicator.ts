import { inTheBrowser } from "#/spec/fixtures.ts";
import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const page = inTheBrowser(() => document.documentElement);

export const floatingIndicatorFixtures = {
  FloatingIndicator: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { target: page, parent: page, children: "Content" },
    rendersWith: ["target", "parent"],
    rendersOnlyInTheBrowser: true,
    keptStyle: { visibility: "hidden" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof floatingIndicatorFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
