import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const progressFixtures = {
  Progress: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { value: 40, "aria-label": "Upload" },
    wraps: "ProgressRoot",
  },
  ProgressLabel: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "ProgressRoot",
  },
  ProgressRoot: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    standalone: true,
  },
  ProgressSection: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { value: 40, "aria-label": "Upload", children: "Content" },
    carrier: "ProgressRoot",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof progressFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
