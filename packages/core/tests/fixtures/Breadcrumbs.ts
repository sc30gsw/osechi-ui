import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const breadcrumbsFixtures = {
  Breadcrumbs: {
    tag: "nav",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: ["Home", "Current"], separator: "/" },
    drawings: [{ separator: undefined }],
  },
  BreadcrumbsEllipsis: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "x" },
    drawings: [{ children: undefined }],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof breadcrumbsFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
