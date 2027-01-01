import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { EmptyState } = library;

const reads = {
  EmptyState: [["root", theToken, byTestId("EmptyState")]],
  EmptyStateActions: [["root", theToken, byTestId("EmptyState.Actions")]],
  EmptyStateDescription: [["root", theToken, byTestId("EmptyState.Description")]],
  EmptyStateIndicator: [["root", theToken, byTestId("EmptyState.Indicator")]],
  EmptyStateTitle: [["root", theToken, byTestId("EmptyState.Title")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const emptyStateFontFamily: FontFamilySection = {
  markup: () => (
    <EmptyState data-testid="EmptyState">
      <EmptyState.Indicator data-testid="EmptyState.Indicator">i</EmptyState.Indicator>
      <EmptyState.Title data-testid="EmptyState.Title">No orders</EmptyState.Title>
      <EmptyState.Description data-testid="EmptyState.Description">None yet</EmptyState.Description>
      <EmptyState.Actions data-testid="EmptyState.Actions">Refresh</EmptyState.Actions>
    </EmptyState>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
