import { expect, test } from "vite-plus/test";
import { headPage } from "#/spec/head-page.ts";
import { createDocumentTitle } from "#/src/index.ts";
import { mount } from "#/tests/support/browser-harness.ts";

test("it sets the title once the owner's effects run, not while the component is set up", () => {
  const page = headPage();
  try {
    document.title = "Before";
    const during = mount(() => {
      createDocumentTitle("After");
      return document.title;
    });
    expect([during, document.title]).toEqual(["Before", "After"]);
  } finally {
    page.restore();
  }
});
