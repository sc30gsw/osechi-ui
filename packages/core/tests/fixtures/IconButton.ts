import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const iconButtonFixtures = {
  IconButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "★", loading: true },
    keptOff: { loaderProps: {} },
    drawings: [{ loading: true }],
    paintsAColor: true,
  },
  IconButtonGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Group" },
    keptOff: { orientation: "vertical" },
    standalone: true,
  },
  IconButtonGroupSection: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Section" },
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof iconButtonFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
