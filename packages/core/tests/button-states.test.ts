import { expect, test } from "vite-plus/test";
import { decideButtonClick } from "#/src/button-states.ts";

test("decideButtonClick answers only whether the click calls the handler", () => {
  expect(decideButtonClick({ disabled: true, dataDisabled: false, loading: false })).toEqual({
    callsHandler: false,
  });
  expect(decideButtonClick({ disabled: false, dataDisabled: false, loading: true })).toEqual({
    callsHandler: false,
  });
  expect(decideButtonClick({ disabled: false, dataDisabled: true, loading: false })).toEqual({
    callsHandler: true,
  });
  expect(decideButtonClick({ disabled: false, dataDisabled: false, loading: false })).toEqual({
    callsHandler: true,
  });
});
