import { expect, test } from "vite-plus/test";
import { acceptsTheRequest } from "#/src/accordion-request.ts";

test("disableCollapse refuses only to close the last item that is open", () => {
  const closes = (open: readonly string[], multiple = false, disableCollapse = true) =>
    acceptsTheRequest(open, [], multiple, disableCollapse);
  expect(closes(["a"])).toBe(false);
  expect(closes([])).toBe(true);
  expect(closes(["a"], true)).toBe(true);
  expect(closes(["a"], false, false)).toBe(true);
  expect(acceptsTheRequest(["a"], ["b"], false, true)).toBe(true);
});
