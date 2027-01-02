import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const buttonFixtures = {
  Button: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, leftSection: true, rightSection: true },
    props: { children: "Label", leftSection: "L", rightSection: "R", loading: true },
    keptOff: { fullWidth: true, loaderProps: {} },
    drawings: [{ loading: true }],
    stateMarks: [{ props: { loading: true }, marks: ["data-loading"] }],
    paintsAColor: true,
  },
  ButtonGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Group" },
    keptOff: { orientation: "vertical" },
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
