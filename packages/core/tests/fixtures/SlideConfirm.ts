import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const slideConfirmFixtures = {
  SlideConfirm: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: {
      icon: true,
      pendingLabel: true,
      doneLabel: true,
      failedLabel: true,
    },
    props: {
      label: "Label",
      hint: "Press again to confirm",
      onConfirm: () => undefined,
    },
    wraps: "Button",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof slideConfirmFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
