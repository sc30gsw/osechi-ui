import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const notificationFixtures = {
  Notification: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, icon: true, title: true },
    props: {
      icon: "I",
      title: "Title",
      children: "Content",
      actionProps: { children: "Undo" },
    },
    drawnBy: { action: "Button", closeButton: "CloseButton" },
    partsMissingFromServerMarkup: ["loader"],
    drawings: [{ loading: true, title: "Title", children: "Content" }],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof notificationFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
