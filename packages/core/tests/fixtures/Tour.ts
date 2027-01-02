import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const aDiv = {
  tag: "div",
  booleanAttribute: "hidden",
  takesDisplay: true,
  polymorphic: false,
} as const;

const inATour = {
  carrier: "TourRoot",
  namedInsideOf: "Tour or Tour.Root",
  carrierProps: { active: true, stepsCount: 3, withinPortal: false },
} as const;

export const tourFixtures = {
  Tour: {
    ...aDiv,
    elementProps: { children: "membersOnly" },
    props: {
      active: true,
      withinPortal: false,
      transitionProps: { duration: 0 },
      children: [],
    },
    rendersWith: ["active"],
  },
  TourBeacon: {
    ...aDiv,
    ...inATour,
    tag: "button",
    booleanAttribute: "disabled",
    elementProps: {},
    props: { target: "body" },
    rendersWith: ["target"],
    rendersOnlyInTheBrowser: true,
  },
  TourBody: {
    ...aDiv,
    ...inATour,
    elementProps: { children: true },
    props: { children: "Content" },
  },
  TourCloseButton: {
    ...aDiv,
    ...inATour,
    tag: "button",
    booleanAttribute: "disabled",
    elementProps: { children: true, icon: true },
    props: { icon: "x", children: "Content" },
    wraps: "CloseButton",
  },
  TourNavigation: {
    ...aDiv,
    ...inATour,
    elementProps: {},
    props: {},
    drawnBy: { navigationButton: "Button" },
  },
  TourOverlay: {
    ...aDiv,
    ...inATour,
    tag: "svg",
    elementProps: {},
    props: { targetRect: { top: 0, left: 0, width: 10, height: 10 } },
    placedFromTheLeft: ["spotlight"],
  },
  TourRoot: {
    ...aDiv,
    elementProps: { children: true },
    props: { active: true, stepsCount: 3, withinPortal: false, children: "Content" },
    rendersWith: ["active", "stepsCount"],
    standalone: true,
  },
  TourTitle: {
    ...aDiv,
    ...inATour,
    tag: "h3",
    elementProps: { children: true },
    props: { children: "Content" },
  },
  TourTooltip: {
    ...aDiv,
    ...inATour,
    elementProps: { children: true },
    props: { mounted: true, transitionProps: { duration: 0 }, children: "Content" },
    rendersWith: ["mounted"],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof tourFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
