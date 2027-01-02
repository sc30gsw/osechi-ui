import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const alertFixtures = {
  Alert: {
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { title: true, icon: true, children: true },
    props: {
      title: "Title",
      icon: "i",
      children: "Message",
      withCloseButton: true,
    },
    keptOff: { closeButtonLabel: "Dismiss" },
    drawnBy: { closeButton: "CloseButton" },
    stateMarks: [{ props: { withCloseButton: true }, marks: ["data-with-close-button"] }],
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof alertFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
