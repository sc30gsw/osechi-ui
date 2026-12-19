import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Grid } = library;

const reads = {
  Grid: [["root", theApps, byTestId("Grid")]],
  GridCol: [["root", theApps, byTestId("Grid.Col")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const gridFontFamily: FontFamilySection = {
  markup: () => (
    <Grid data-testid="Grid">
      <Grid.Col data-testid="Grid.Col">Column</Grid.Col>
    </Grid>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
