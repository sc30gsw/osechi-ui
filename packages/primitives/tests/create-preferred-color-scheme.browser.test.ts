import { expect, test } from "vite-plus/test";
import { createPreferredColorScheme } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("it gives the browser's own preference", () => {
  const preferred = mount(() => createPreferredColorScheme());
  const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  expect(preferred()).toBe(dark ? "dark" : "light");
});

test("an error of matchMedia other than a SecurityError reaches the caller", () => {
  const restore = replaced(window, "matchMedia", () => {
    throw new TypeError("unexpected failure");
  });
  try {
    const preferred = mount(() => createPreferredColorScheme("dark"));
    expect(() => preferred()).toThrow("unexpected failure");
  } finally {
    restore();
  }
});
