import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const emptyStateFixtures = {
  EmptyState: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, icon: true, title: true, description: true },
    props: { children: "Content", icon: "i", title: "No orders", description: "None yet" },
    standalone: true,
  },
  EmptyStateActions: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Refresh" },
    carrier: "EmptyState",
    carrierProps: {},
  },
  EmptyStateDescription: {
    tag: "p",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "None yet" },
    carrier: "EmptyState",
    carrierProps: {},
  },
  EmptyStateIndicator: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "i" },
    carrier: "EmptyState",
    carrierProps: {},
  },
  EmptyStateTitle: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "No orders" },
    carrier: "EmptyState",
    carrierProps: {},
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof emptyStateFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
