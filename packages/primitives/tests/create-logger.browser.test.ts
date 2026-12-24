import { createRoot } from "solid-js";
import { expect, test } from "vite-plus/test";
import { loggedDuring } from "#/spec/logged.ts";
import { createLogger } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("an owner disposed before its effects run logs nothing", () => {
  const lines = loggedDuring({ replaced }, () => {
    mount(() =>
      createRoot((dispose) => {
        createLogger("Dropped", ["a value"]);
        dispose();
      }),
    );
  });
  expect(lines).toEqual([]);
});
