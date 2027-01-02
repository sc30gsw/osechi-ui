import { createComponent, type JSX } from "@solidjs/web";
import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type * as Animated from "../../../animated/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

const animated = (await import("../../../animated/dist/index.js")) as typeof Animated;

const row = (() =>
  createComponent(animated.SwipeActionsRow, {
    value: "ann",
    get children() {
      return [
        createComponent(animated.SwipeActionsContent, { children: "Ann" }),
        createComponent(animated.SwipeActionsActions, {
          side: "end",
          get children() {
            return createComponent(animated.SwipeActionsAction, { children: "Delete" });
          },
        }),
      ];
    },
  })) as unknown as JSX.Element;

export const swipeActionsFixtures = {
  SwipeActions: {
    tag: "ul",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { rowDescription: "Arrows show the actions", children: row },
  },
  SwipeActionsRow: {
    tag: "li",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { value: "ann", children: "Ann" },
  },
  SwipeActionsContent: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "Ann" },
    within: "SwipeActionsRow",
  },
  SwipeActionsActions: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { side: "end", children: "Delete" },
    within: "SwipeActionsRow",
  },
  SwipeActionsAction: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { leftSection: true, children: true },
    props: { leftSection: "×", children: "Delete" },
    within: "SwipeActionsActions",
    wraps: "UnstyledButton",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof swipeActionsFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
