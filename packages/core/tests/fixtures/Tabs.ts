import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const tabsFixtures = {
  Tabs: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: {
      activateTabWithKeyboard: true,
      allowTabDeactivation: true,
      autoContrast: true,
      defaultValue: "a",
      inverted: true,
      keepMounted: true,
      keepMountedMode: "display-none",
      loop: true,
      orientation: "horizontal",
      placement: "left",
      value: "a",
    },
  },
  TabsIndicator: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  TabsList: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    keptOff: { grow: true },
  },
  TabsPanel: {
    tag: "div",
    booleanAttribute: "inert",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { value: "first", children: "Content" },
    keptOff: { keepMounted: true },
  },
  TabsTab: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, leftSection: true, rightSection: true },
    props: { value: "first", leftSection: "Left", rightSection: "Right", children: "Label" },
    keptOff: { variant: "pills", color: "red" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tabsFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
