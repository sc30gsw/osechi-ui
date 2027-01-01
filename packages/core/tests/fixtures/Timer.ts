import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const timerFixtures = {
  Timer: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: undefined, startMs: 90_000 },
    keptOff: { autoStart: true, countdown: true, interval: 100 },
    standalone: true,
  },
  TimerControl: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { action: "start", children: "Start" },
    carrier: "Timer",
  },
  TimerSegment: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {},
    props: { type: "minutes" },
    carrier: "Timer",
    keptOff: { pad: 3 },
  },
  TimerSeparator: {
    tag: "span",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Content" },
    carrier: "Timer",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof timerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
