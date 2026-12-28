import { expect, test, vi } from "vite-plus/test";
import { callHandler } from "#/src/call-handler.ts";

test("a value that is no handler and no bound pair is not called", () => {
  const handler = vi.fn();
  for (const given of [
    undefined,
    null,
    "click",
    { 0: handler },
    [],
    [undefined, "data"],
    ["a", "b"],
  ]) {
    expect(() => callHandler(given, new Event("click"))).not.toThrow();
  }
  expect(handler).not.toHaveBeenCalled();
});
