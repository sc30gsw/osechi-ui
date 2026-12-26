import { expect, inject, test } from "vite-plus/test";

const url = inject("playgroundUrl");

test("the server links the entry's stylesheet in the page's head and preloads no script, which the page loads as a module", async () => {
  const response = await fetch(url);
  const head = (await response.text()).split("</head>")[0];

  expect(head).toMatch(/<link\b[^>]*\brel="?stylesheet\b/);
  expect(response.headers.get("link") ?? "").not.toContain("as=script");
  expect(head).not.toMatch(/<link\b[^>]*\bas="?script\b/);
});
