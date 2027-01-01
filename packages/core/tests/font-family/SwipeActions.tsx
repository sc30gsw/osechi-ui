import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";

const { SwipeActions } = library;

const reads = {
  SwipeActions: [["root", theApps, byTestId("SwipeActions")]],
  SwipeActionsRow: [["root", theApps, byTestId("SwipeActionsRow")]],
  SwipeActionsContent: [["root", theApps, byTestId("SwipeActionsContent")]],
  SwipeActionsActions: [["root", theApps, byTestId("SwipeActionsActions")]],
  SwipeActionsAction: [["root", theToken, byTestId("SwipeActionsAction")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const swipeActionsFontFamily: FontFamilySection = {
  markup: () => (
    <SwipeActions rowDescription="Arrows show the actions" data-testid="SwipeActions">
      <SwipeActions.Row value="ann" data-testid="SwipeActionsRow">
        <SwipeActions.Content data-testid="SwipeActionsContent">Ann</SwipeActions.Content>
        <SwipeActions.Actions side="end" data-testid="SwipeActionsActions">
          <SwipeActions.Action data-testid="SwipeActionsAction">Delete</SwipeActions.Action>
        </SwipeActions.Actions>
      </SwipeActions.Row>
    </SwipeActions>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
