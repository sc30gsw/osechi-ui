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
      "--layer-enter-delay": "initial",
      "--layer-enter-duration": "150ms",
      "--layer-exit-delay": "initial",
      "--layer-exit-duration": "100ms",
      "--layer-in-opacity": "1",
      "--layer-from-opacity": "1",
      "--layer-from-transform": "none",
      "--layer-from-transform-origin": "var(--transform-origin, center)",
      "--layer-in-transform": "none",
      "--layer-in-transform-origin": "var(--transform-origin, center)",
      "--layer-out-opacity": "0",
      "--layer-out-transform": "scale(0.95)",
      "--layer-out-transform-origin": "var(--transform-origin, center)",
      "--layer-timing-function": "var(--osechi-ease-smooth)",
      "--layer-transition-property": "opacity, transform",
      width: "max-content",
      "z-index": "300",
    },
    keptPartStyles: {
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
  PopoverScrollArea: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content", type: "always" },
    wraps: "ScrollAreaAutosize",
    standalone: true,
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof popoverFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
