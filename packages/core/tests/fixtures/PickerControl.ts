import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const pickerControlFixtures = {
  PickerControl: {
    outOfAnAgentsReach: "told by its parent",
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: false,
    elementProps: { children: true },
    props: { children: "March" },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof pickerControlFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
