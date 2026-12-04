import { expect, test } from "vite-plus/test";
import { upstreamExceptions } from "../../../tests/support/upstream-diagnostic-exceptions.ts";

test("no upstream exception is past its expiry date", () => {
  const today = new Date().toISOString().slice(0, 10);

  expect(upstreamExceptions.filter((exception) => exception.expires < today)).toEqual([]);
});
