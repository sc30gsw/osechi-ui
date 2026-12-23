import { expect, test } from "vite-plus/test";
import { type ButtonInteraction, decideButtonClick } from "#/src/button-states.ts";

const cases: [state: ButtonInteraction, callsHandler: boolean][] = [
  [{ disabled: true, dataDisabled: false, loading: false }, false],
  [{ disabled: false, dataDisabled: false, loading: true }, false],
  [{ disabled: false, dataDisabled: true, loading: false }, true],
  [{ disabled: false, dataDisabled: false, loading: false }, true],
];

test.each(cases)(
  "decideButtonClick answers only whether the click calls the handler: %j is %s",
  (state, callsHandler) => {
    expect(decideButtonClick(state)).toEqual({ callsHandler });
  },
);
