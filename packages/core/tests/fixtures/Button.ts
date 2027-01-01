import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const buttonFixtures = {
  Button: {
    paintsAColor: true,
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, leftSection: true, rightSection: true },
    props: { children: "Label", leftSection: "L", rightSection: "R", loading: true },
    drawings: [{ loading: true }],
  },
  ButtonGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Group" },
    standalone: true,
  },
  ButtonGroupSection: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Section" },
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof buttonFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
