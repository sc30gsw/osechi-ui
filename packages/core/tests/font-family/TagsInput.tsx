import type * as Library from "#/src/index.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";
import type { ComponentName } from "#/tests/fixtures.ts";

const { TagsInput } = library;

const reads = {
  TagsInput: [["control", theToken, byTestId("TagsInput")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const tagsInputFontFamily: FontFamilySection = {
  markup: () => (
    <TagsInput
      data-testid="TagsInput"
      aria-label="City"
      data={["Tokyo"]}
      defaultValue={["Tokyo"]}
    />
  ),
  reads,
  throughTheRoot: [
    {
      name: "TagsInput",
      markup: (props) => (
        <TagsInput {...props} label="City" data={["Tokyo"]} defaultValue={["Tokyo"]} />
      ),
      parts: [
        ["label", "label"],
        ["field", "input"],
      ],
    },
  ],
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
