import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  inside,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { Breadcrumbs } = library;

const reads = {
  Breadcrumbs: [
    ["root", theToken, byTestId("Breadcrumbs")],
    ["breadcrumb", theToken, inside("Breadcrumbs", `.${Breadcrumbs.classes.breadcrumb}`)],
    ["separator", theToken, inside("Breadcrumbs", `.${Breadcrumbs.classes.separator}`)],
  ],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const breadcrumbsFontFamily: FontFamilySection = {
  markup: () => <Breadcrumbs data-testid="Breadcrumbs">{["Home", "Current"]}</Breadcrumbs>,
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
