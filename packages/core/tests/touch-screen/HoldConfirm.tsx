import { library } from "#/tests/font-family.ts";
import type { TouchCases } from "#/tests/touch-screen.ts";

const { HoldConfirm } = library;

const given = { hint: "Hold to delete", onConfirm: () => undefined } as const;

export const holdConfirmTouch: TouchCases = {
  "filled HoldConfirm": { view: () => <HoldConfirm {...given}>Delete</HoldConfirm> },
  "light HoldConfirm": {
    view: () => (
      <HoldConfirm variant="light" color="red" {...given}>
        Delete
      </HoldConfirm>
    ),
  },
};
