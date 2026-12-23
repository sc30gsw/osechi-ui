import { expect, test } from "vite-plus/test";
import { languageChanges } from "#/spec/language-checks.ts";
import { createBrowserLanguage } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("it follows the window's language even when a page handler stops the languagechange event", async () => {
  const stop = (event: Event) => event.stopImmediatePropagation();
  const language = mount(() => createBrowserLanguage());
  expect(language()).toBe(navigator.language);

  window.addEventListener("languagechange", stop);
  const restore = await languageChanges({ replaced }, "language", "ja-JP");
  try {
    expect(language()).toBe("ja-JP");
  } finally {
    restore();
    window.removeEventListener("languagechange", stop);
  }
});
