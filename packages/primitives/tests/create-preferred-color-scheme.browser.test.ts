import { expect, test } from "vite-plus/test";
import { createPreferredColorScheme } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";

test("it gives the browser's own preference", () => {
  const preferred = mount(() => createPreferredColorScheme());
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  expect(preferred()).toBe(dark ? "dark" : "light");
});
