import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const popoverFixtures = {
  PopoverDropdown: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Popover",
    carrierProps: { opened: true, withinPortal: false, withArrow: true },
    keptStyle: {
      "--popover-enter-delay": "initial",
      "--popover-enter-duration": "150ms",
      "--popover-exit-delay": "initial",
      "--popover-exit-duration": "150ms",
      "--popover-in-opacity": "1",
      "--popover-in-transform": "initial",
      "--popover-in-transform-origin": "initial",
      "--popover-out-opacity": "0",
      "--popover-out-transform": "initial",
      "--popover-out-transform-origin": "initial",
      "--popover-timing-function": "var(--osechi-ease-smooth)",
      "--popover-transition-property": "opacity",
      width: "max-content",
      "z-index": "300",
    },
    keptPartStyle: {
      arrow: {
        width: "7px",
        height: "7px",
        position: "absolute",
        left: "calc(var(--arrow-offset) - 3.5px)",
        top: "-3.5px",
        "border-top-left-radius": "0px",
        "border-bottom-color": "transparent",
        "border-right-color": "transparent",
        transform: "rotate(45deg)",
        "clip-path": "polygon(0 100%, 0 0, 100% 0)",
      },
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof popoverFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
