import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const holdConfirmFixtures = {
  HoldConfirm: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      children: true,
      hint: true,
      leftSection: true,
      rightSection: true,
      pendingLabel: true,
      doneLabel: true,
      failedLabel: true,
    },
    props: {
      children: "Label",
      hint: "Hold to confirm",
      pendingLabel: "Confirming",
      doneLabel: "Confirmed",
      failedLabel: "Not confirmed",
      leftSection: "L",
      rightSection: "R",
      onConfirm: () => undefined,
      status: "pending",
    },
    drawings: [
      { hint: "Hold to confirm", leftSection: "L", onConfirm: () => undefined, status: "pending" },
    ],
    wraps: "Button",
    handlersNotTaken: ["onClick"],
    keptStyle: { "--hold-delay": "1000ms" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof holdConfirmFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
