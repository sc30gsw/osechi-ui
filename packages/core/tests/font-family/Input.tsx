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

const { Input } = library;

const reads = {
  Input: [
    ["control", theToken, byTestId("Input")],
    ["root", theApps, (host) => byTestId("Input")(host)?.parentElement ?? null],
  ],
  InputClearButton: [["root", theToken, byTestId("Input.ClearButton")]],
  InputDescription: [["root", theToken, byTestId("Input.Description")]],
  InputError: [["root", theToken, byTestId("Input.Error")]],
  InputLabel: [["root", theToken, byTestId("Input.Label")]],
  InputPlaceholder: [["root", theToken, byTestId("Input.Placeholder")]],
  InputSuccess: [["root", theToken, byTestId("Input.Success")]],
  InputWrapper: [["root", theApps, byTestId("Input.Wrapper")]],
} satisfies {
  readonly [Name in keyof typeof Library as Name extends ComponentName ? Name : never]?: Read[];
};

export const inputFontFamily: FontFamilySection = {
  markup: () => (
    <>
      <Input data-testid="Input" aria-label="Mail" />
      <Input.Wrapper data-testid="Input.Wrapper" label="Wrapped" description="Hint">
        <Input aria-label="Wrapped" />
      </Input.Wrapper>
      <Input.ClearButton data-testid="Input.ClearButton" aria-label="Clear" />
      <Input.Label data-testid="Input.Label">Label</Input.Label>
      <Input.Description data-testid="Input.Description">Hint</Input.Description>
      <Input.Error data-testid="Input.Error">Wrong</Input.Error>
      <Input.Success data-testid="Input.Success">Fine</Input.Success>
      <Input.Placeholder data-testid="Input.Placeholder">Pick one</Input.Placeholder>
    </>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
