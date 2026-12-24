import { expect, test } from "vite-plus/test";
import { languageChanges } from "#/spec/language-checks.ts";
import { createPreferredLanguages } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("it gives the browser's own list, then the list after a languagechange", async () => {
  const languages = mount(() => createPreferredLanguages());
  expect(languages()).toEqual(navigator.languages);

  const restore = await languageChanges({ replaced }, "languages", ["ja-JP", "en"]);
  try {
    expect(languages()).toEqual(["ja-JP", "en"]);
  } finally {
    restore();
  }
});
