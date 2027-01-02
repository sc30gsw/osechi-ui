import { createComponent, dynamic, type JSX } from "@solidjs/web";
import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const target = (() =>
  createComponent(
    dynamic(() => "button"),
    { children: "Target" },
  )) as unknown as JSX.Element;

const label = (() =>
  createComponent(
    dynamic(() => "canvas"),
    { width: 80, height: 16 },
  )) as unknown as JSX.Element;

export const tooltipFixtures = {
  Tooltip: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true, children: "sole" },
    refusesAs: "Tooltip",
    handlersHeardOffItsRef: [
      "onMouseOver",
      "onFocusIn",
      "onFocusOut",
      "onBlur",
      "onKeyDown",
      "onMouseDown",
      "onDblClick",
      "onFocus",
    ],
    besideItsTarget: "button",
    props: {
      label,
      children: target,
      opened: true,
      withArrow: true,
      withinPortal: false,
    },
    rendersWith: ["opened"],
    keptStyle: {
      "--layer-enter-delay": "initial",
      "--layer-enter-duration": "150ms",
      "--layer-exit-delay": "initial",
      "--layer-exit-duration": "100ms",
      "--layer-from-opacity": "1",
      "--layer-from-transform": "none",
      "--layer-from-transform-origin": "var(--transform-origin, center)",
      "--layer-in-opacity": "1",
      "--layer-in-transform": "none",
      "--layer-in-transform-origin": "var(--transform-origin, center)",
      "--layer-out-opacity": "0",
      "--layer-out-transform": "scale(0.95)",
      "--layer-out-transform-origin": "var(--transform-origin, center)",
      "--layer-timing-function": "var(--osechi-ease-smooth)",
      "--layer-transition-property": "opacity, transform",
      "z-index": "300",
    },
    keptPartStyles: {
      arrow: {
        width: "4px",
        height: "4px",
        position: "absolute",
        left: "calc(var(--arrow-offset) - 2px)",
        bottom: "-2px",
        "border-bottom-right-radius": "0px",
        "border-left-color": "transparent",
        "border-top-color": "transparent",
        transform: "rotate(45deg)",
        "clip-path": "polygon(0 100%, 100% 100%, 100% 0)",
      },
    },
  },
  TooltipFloating: {
    outOfAnAgentsReach: "a button that the fixture writes",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { label: true, children: "sole" },
    refusesAs: "Tooltip.Floating",
    handlersHeardOffItsRef: [
      "onMouseOver",
      "onFocusIn",
      "onFocusOut",
      "onBlur",
      "onKeyDown",
      "onMouseDown",
      "onDblClick",
      "onFocus",
      "onMouseEnter",
      "onMouseLeave",
      "onClick",
    ],
    besideItsTarget: "button",
    standalone: true,
    keptStyle: {
      bottom: "auto",
      "inset-inline-start": "0",
      left: "auto",
      margin: "0",
      position: "fixed",
      right: "auto",
      "z-index": "300",
    },
    props: { label: "Drop here", children: target, defaultOpened: true, withinPortal: false },
    keptOff: {
      position: "left",
      offset: 4,
      disabled: true,
      zIndex: 400,
      portalProps: { reuseTargetNode: false },
      color: "red",
    },
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tooltipFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
