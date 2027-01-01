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

const { Stepper } = library;

const reads = {
  Stepper: [["root", theApps, byTestId("Stepper")]],
  StepperStep: [["root", theToken, byTestId("Stepper.Step")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const stepperFontFamily: FontFamilySection = {
  markup: () => (
    <Stepper data-testid="Stepper">
      <Stepper.Step data-testid="Stepper.Step" label="Account" />
    </Stepper>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
