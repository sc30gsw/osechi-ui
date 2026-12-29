import { test } from "@e2e-dev/web";
import { expect } from "e2e";
import { policyHeader } from "#/src/middleware.ts";
import { urlOfSections } from "#/tests/support/shows-only.ts";

test("the development server's SSR markup carries Tabs and the style nonce before hydration", async ({
  app,
}) => {
  const response = await fetch(urlOfSections(app.baseUrl, "../../src/sections/TabsSection.tsx"));
  const html = await response.text();

  expect(response.headers.get(policyHeader)).toContain("style-src 'self' 'nonce-");
  expect(html).toContain('role="tab"');
  expect(html).toContain('aria-selected="true"');
  expect(html).toContain("nonce=");
});
