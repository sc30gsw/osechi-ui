import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const undoButtonFixtures = {
  UndoButton: {
    tag: "button",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: {
      children: true,
      leftSection: true,
      rightSection: true,
      settledLabel: true,
    },
    props: {
      children: "Archive",
      leftSection: "L",
      rightSection: "R",
      loading: true,
      onAct: () => {},
      onUndo: () => {},
      settledLabel: "Archived",
      undoLabel: "Undo",
    },
    drawings: [{ loading: true, onAct: () => {}, onUndo: () => {}, undoLabel: "Undo" }],
    wraps: "Button",
  },
} satisfies { readonly [Name in keyof LibraryExports]?: FixtureOf<Name> };

type Own = typeof undoButtonFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
