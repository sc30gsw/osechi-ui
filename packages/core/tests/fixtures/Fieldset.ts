import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const fieldsetFixtures = {
  Fieldset: {
    tag: "fieldset",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, legend: true },
    props: { legend: "Legend", children: "Content" },
    keptOff: { legendPlacement: "inside" },
    drawings: [{ legend: "Legend" }],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof fieldsetFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
