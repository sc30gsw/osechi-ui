import type * as Library from "#/src/index.ts";
import type { FixtureOf } from "#/tests/fixtures.ts";

export const fileInputFixtures = {
  FileInput: {
    outOfAnAgentsReach: "a file",
    tag: "div",
    booleanAttribute: "disabled",
    takesDisplay: true,
    polymorphic: true,
    elementProps: {
      bottomSection: true,
      description: true,
      error: "flag",
      label: true,
      leftSection: true,
      placeholder: true,
      rightSection: "removable",
      success: "flag",
    },
    props: {
      value: null,
      label: "Label",
      withAsterisk: true,
      description: "Hint",
      error: "Err",
      success: "Ok",
      placeholder: "Pick a file",
      leftSection: "L",
      rightSection: "R",
      bottomSection: "B",
    },
    rendersWith: ["value"],
    drawnBy: { placeholder: "InputPlaceholder" },
    hiddenBy: { success: "error" },
    keptStylesOutsideParts: { input: { display: "none" } },
    controlPart: "input",
    controlOwner: "Input",
    wraps: "InputBase",
  },
} satisfies { readonly [Name in keyof typeof Library]?: FixtureOf<Name> };

type Own = typeof fileInputFixtures;

declare module "#/tests/fixtures.ts" {
  interface Fixtures extends Own {}
}
