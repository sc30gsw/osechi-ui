import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theApps,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { IconButton } = library;

const reads = {
  IconButton: [["root", theToken, byTestId("IconButton")]],
  IconButtonGroup: [["root", theApps, byTestId("IconButton.Group")]],
  IconButtonGroupSection: [["root", theToken, byTestId("IconButton.GroupSection")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const iconButtonFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <IconButton data-testid="IconButton">A</IconButton>
      <IconButton.Group data-testid="IconButton.Group">
        <IconButton.GroupSection data-testid="IconButton.GroupSection">
          Section
        </IconButton.GroupSection>
      </IconButton.Group>
    </>
  ),
  reads,
  throughTheRoot: [
    {
      name: "IconButton.Group",
      markup: (props) => (
        <IconButton.Group {...props}>
          <IconButton.GroupSection data-read="section">Section</IconButton.GroupSection>
          <IconButton data-read="button">A</IconButton>
        </IconButton.Group>
      ),
      parts: [
        ["section", "[data-read=section]"],
        ["button", "[data-read=button]"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
