import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const weekPickerFixtures = {
  WeekPicker: {
    outOfAnAgentsReach: "a date",
    tag: "div",
    booleanAttribute: "hidden",
    takesDisplay: true,
    polymorphic: false,
    partsMissingFromServerMarkup: ["weekPickerRoot", "presetsList", "presetButton"],
    wraps: "Calendar",
    drawsLeastWith: { level: "decade" },
    elementProps: { nextIcon: true, previousIcon: true },
    props: {
      defaultDate: "2026-01-15",
      nextIcon: "x",
      nextLabel: "Turn the page",
      previousIcon: undefined,
      previousLabel: "Turn the page",
    },
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof weekPickerFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
