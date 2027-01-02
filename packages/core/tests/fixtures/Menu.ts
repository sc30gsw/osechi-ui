import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";
import { popoverFixtures } from "#/tests/fixtures/Popover.ts";

const inAMenu = {
  tag: "div",
  booleanAttribute: "hidden",
  takesDisplay: true,
  polymorphic: false,
  elementProps: { children: true },
  props: { children: "Content" },
  carrier: "Menu",
  carrierProps: {},
} as const;

const checkedInAMenu = {
  outOfAnAgentsReach: "told by its parent",
  tag: "button",
  booleanAttribute: "disabled",
  takesDisplay: true,
  polymorphic: false,
  elementProps: { children: true, checkIcon: "removable", rightSection: true },
  carrier: "Menu",
  carrierProps: {},
} as const;

export const menuFixtures = {
  MenuCheckboxItem: {
    ...checkedInAMenu,
    props: { checked: true, checkIcon: "C", children: "Label", rightSection: "R" },
  },
  MenuDivider: inAMenu,
  MenuDropdown: {
    ...inAMenu,
    carrierProps: { opened: true, withinPortal: false, withArrow: true, trapFocus: false },
    wraps: "PopoverDropdown",
    keptStyle: popoverFixtures.PopoverDropdown.keptStyle,
    keptPartStyles: popoverFixtures.PopoverDropdown.keptPartStyles,
  },
  MenuItem: {
    outOfAnAgentsReach: "told by its parent",
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: { children: true, description: true, leftSection: true, rightSection: true },
    props: { children: "Label", description: "More", leftSection: "L", rightSection: "R" },
    carrier: "Menu",
    carrierProps: { alignItemsLabels: "all" },
  },
  MenuLabel: inAMenu,
  MenuRadioItem: {
    ...checkedInAMenu,
    props: { checked: true, checkIcon: "C", children: "Label", rightSection: "R", value: "label" },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof menuFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
