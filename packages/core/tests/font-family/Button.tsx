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

const { Button } = library;

const reads = {
  Button: [["root", theToken, byTestId("Button")]],
  ButtonGroup: [["root", theApps, byTestId("Button.Group")]],
  ButtonGroupSection: [["root", theToken, byTestId("Button.GroupSection")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const buttonFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Button data-testid="Button">Save</Button>
      <Button.Group data-testid="Button.Group">
        <Button.GroupSection data-testid="Button.GroupSection">Section</Button.GroupSection>
      </Button.Group>
    </>
  ),
  reads,
  throughTheRoot: [
    {
      name: "Button.Group",
      markup: (props) => (
        <Button.Group {...props}>
          <Button.GroupSection data-read="section">Section</Button.GroupSection>
          <Button data-read="button">Save</Button>
        </Button.Group>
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
