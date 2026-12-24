import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Card } = library;

const reads = {
  Card: [["root", theApps, byTestId("Card")]],
  CardSection: [["root", theApps, byTestId("Card.Section")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const cardFontFamily: FontFamilySection = {
  markup: () => (
    <Card data-testid="Card">
      Card
      <Card.Section data-testid="Card.Section">Section</Card.Section>
    </Card>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
