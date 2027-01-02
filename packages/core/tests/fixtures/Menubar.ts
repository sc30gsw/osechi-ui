import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";
import { menuFixtures } from "#/tests/fixtures/Menu.ts";

const inAMenu = {
  within: "MenubarMenu",
  withinProps: { keepMounted: true, withArrow: true, withinPortal: false },
} as const;

export const menubarFixtures = {
  Menubar: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  MenubarDropdown: {
    ...menuFixtures.MenuDropdown,
    carrier: "Menubar",
    carrierProps: {},
    ...inAMenu,
    booleanAttribute: "itemscope",
    wraps: "MenuDropdown",
    keptStyle: {
      ...menuFixtures.MenuDropdown.keptStyle,
      "--layer-from-opacity": "0",
      "--layer-from-transform": "translateY(-4px) scale(0.9)",
    },
    keptPartStyles: {
      arrow: { ...menuFixtures.MenuDropdown.keptPartStyles.arrow, left: "24px" },
    },
  },
  MenubarTarget: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "File" },
    ...inAMenu,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof menubarFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
