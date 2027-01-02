import { expect, test, vi } from "vite-plus/test";
import { callHandler, callHandlerWith } from "#/src/call-handler.ts";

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

test("a bound pair is called only with an event, and a function with whatever is given", () => {
  const handler = vi.fn();
  callHandlerWith([handler, "data"], ["a value"]);
  callHandlerWith([handler, "data"], [null]);
  expect(handler).not.toHaveBeenCalled();
  callHandlerWith(handler, ["a value", 2]);
  expect(handler).toHaveBeenCalledWith("a value", 2);
});
