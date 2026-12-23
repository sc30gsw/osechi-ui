import { expect, test } from "vite-plus/test";
import { languageChanges } from "#/spec/language-checks.ts";
import { createBrowserLanguage } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("it gives the browser's own language, then the language after a languagechange", async () => {
  const language = mount(() => createBrowserLanguage());
  expect(language()).toBe(navigator.language);

  const restore = await languageChanges({ replaced }, "language", "ja-JP");
  try {
    expect(language()).toBe("ja-JP");
  } finally {
    restore();
  }
});
