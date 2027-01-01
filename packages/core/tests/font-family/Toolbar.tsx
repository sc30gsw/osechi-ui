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

const { Toolbar } = library;

const reads = {
  Toolbar: [["root", theApps, byTestId("Toolbar")]],
  ToolbarDivider: [],
  ToolbarGroup: [["root", theApps, byTestId("Toolbar.Group")]],
  ToolbarToggle: [["root", theToken, byTestId("Toolbar.Toggle")]],
  ToolbarToggleGroup: [["root", theApps, byTestId("Toolbar.ToggleGroup")]],
  ToolbarToggleItem: [["root", theToken, byTestId("Toolbar.ToggleItem")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const toolbarFontFamily: FontFamilySection = {
  markup: () => (
    <Toolbar aria-label="Text" data-testid="Toolbar">
      <Toolbar.Group data-testid="Toolbar.Group">
        <Toolbar.Toggle data-testid="Toolbar.Toggle">Bold</Toolbar.Toggle>
      </Toolbar.Group>
      <Toolbar.Divider />
      <Toolbar.ToggleGroup data-testid="Toolbar.ToggleGroup" type="single">
        <Toolbar.ToggleItem data-testid="Toolbar.ToggleItem" value="left">
          Left
        </Toolbar.ToggleItem>
      </Toolbar.ToggleGroup>
    </Toolbar>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
