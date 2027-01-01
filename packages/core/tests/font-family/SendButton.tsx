import type { LibraryExports } from "../../../../scripts/library-exports.ts";
import type { ComponentName } from "#/tests/fixtures.ts";
import {
  byTestId,
  type FontFamilySection,
  library,
  type Read,
  theToken,
} from "#/tests/font-family.ts";

const { SendButton } = library;

const reads = {
  SendButton: [["root", theToken, byTestId("SendButton")]],
} satisfies {
  readonly [Name in keyof LibraryExports as Name extends ComponentName ? Name : never]?: Read[];
};

export const sendButtonFontFamily: FontFamilySection = {
  markup: () => (
    <SendButton
      data-testid="SendButton"
      pendingLabel="Sending"
      doneLabel="Sent"
      failedLabel="Not sent"
      onSend={() => undefined}
    >
      Send
    </SendButton>
  ),
  reads,
};

type Own = typeof reads;

declare module "#/tests/font-family.ts" {
  interface FontFamilyReads extends Own {}
}
