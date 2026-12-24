import { expect, test } from "vite-plus/test";
import { createOs } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("it reads the user agent once, when it goes live", () => {
  const restoreFirst = replaced(navigator, "userAgent", "Mozilla/5.0 (Windows NT 10.0)");
  const os = mount(() => createOs());
  restoreFirst();
  const restoreSecond = replaced(navigator, "userAgent", "Mozilla/5.0 (Android 15)");
  try {
    expect(os()).toBe("windows");
  } finally {
    restoreSecond();
  }
});
