import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { SendButton } = library;

const given = {
  pendingLabel: "Sending",
  doneLabel: "Sent",
  failedLabel: "Not sent",
  onSend: () => undefined,
} as const;

export const sendButtonTouch: TouchCases = {
  "filled SendButton": { view: () => <SendButton {...given}>Send</SendButton> },
  "light SendButton": {
    view: () => (
      <SendButton variant="light" color="red" {...given}>
        Send
      </SendButton>
    ),
  },
};
