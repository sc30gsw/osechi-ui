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

const { Progress } = library;

const reads = {
  Progress: [["root", theApps, byTestId("Progress")]],
  ProgressLabel: [["root", theToken, byTestId("Progress.Label")]],
  ProgressRoot: [["root", theApps, byTestId("Progress.Root")]],
  ProgressSection: [["root", theApps, byTestId("Progress.Section")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const progressFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Progress data-testid="Progress" value={40} aria-label="Upload" />
      <Progress.Root data-testid="Progress.Root" size="xl">
        <Progress.Section data-testid="Progress.Section" value={40} aria-label="Documents">
          <Progress.Label data-testid="Progress.Label">Documents</Progress.Label>
        </Progress.Section>
      </Progress.Root>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
