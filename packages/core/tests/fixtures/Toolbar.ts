import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const toolbarFixtures = {
  Toolbar: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  ToolbarDivider: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: {},
    carrier: "Toolbar",
  },
  ToolbarGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Toolbar",
  },
  ToolbarToggle: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true },
    props: { children: "Bold" },
    carrier: "Toolbar",
  },
  ToolbarToggleGroup: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { type: "single", children: "Content" },
    carrier: "Toolbar",
  },
  ToolbarToggleItem: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { value: "bold", children: "Bold" },
    carrier: "Toolbar",
    within: "ToolbarToggleGroup",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof toolbarFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
