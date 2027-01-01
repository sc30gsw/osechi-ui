import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";
import { popoverFixtures } from "#/tests/fixtures/Popover.ts";

const { keptStyle, keptPartStyles } = popoverFixtures.PopoverDropdown;

export const hoverCardFixtures = {
  HoverCardDropdown: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "HoverCard",
    carrierProps: { initiallyOpened: true, withinPortal: false, withArrow: true },
    wraps: "PopoverDropdown",
    keptStyle,
    keptPartStyles,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof hoverCardFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
