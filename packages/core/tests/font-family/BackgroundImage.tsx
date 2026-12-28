import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { BackgroundImage } = library;

const reads = {
  BackgroundImage: [["root", theApps, byTestId("BackgroundImage")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const backgroundImageFontFamily: FontFamilySection = {
  markup: () => (
    <BackgroundImage data-testid="BackgroundImage" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=">
      BackgroundImage
    </BackgroundImage>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
