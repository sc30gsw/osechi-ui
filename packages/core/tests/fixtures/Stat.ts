import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const statFixtures = {
  Stat: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, icon: true, label: true, prefix: true, suffix: true },
    props: {
      children: undefined,
      diff: 4.1,
      icon: "i",
      label: "Revenue",
      prefix: "$",
      suffix: "USD",
      value: 1340.5,
    },
    standalone: true,
  },
  StatCountdown: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { icon: true, label: true, prefix: true, suffix: true },
    props: { icon: "i", label: "Ends in", prefix: "in", suffix: "left", value: 0 },
    wraps: "Stat",
    standalone: true,
  },
  StatDiff: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: undefined, value: 4.1 },
    carrier: "Stat",
  },
  StatIcon: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "i" },
    carrier: "Stat",
  },
  StatLabel: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Revenue" },
    carrier: "Stat",
  },
  StatValue: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, prefix: true, suffix: true },
    props: { children: "1,340.50", prefix: "$", suffix: "USD" },
    carrier: "Stat",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof statFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
