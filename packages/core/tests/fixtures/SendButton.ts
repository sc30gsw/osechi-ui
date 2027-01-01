import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const sendButtonFixtures = {
  SendButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true, pendingLabel: true, doneLabel: true, failedLabel: true },
    props: {
      children: "Label",
      pendingLabel: "Sending",
      doneLabel: "Sent",
      failedLabel: "Not sent",
      onSend: () => undefined,
    },
    drawings: [
      {
        pendingLabel: "Sending",
        doneLabel: "Sent",
        failedLabel: "Not sent",
        onSend: () => undefined,
        status: "pending",
      },
    ],
    wraps: "Button",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof sendButtonFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
