import { expect, test } from "vite-plus/test";
import { callHandler } from "#/src/call-handler.ts";

test("a value that is no handler and no bound pair is not called", () => {
  for (const given of [
    undefined,
    null,
    "click",
    { 0: () => 1 },
    [],
    [undefined, "data"],
    ["a", "b"],
  ]) {
    expect(() => callHandler(given, new Event("click"))).not.toThrow();
  }
});
