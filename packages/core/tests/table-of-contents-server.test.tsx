import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { TableOfContents } from "#/dist/index.js";

const serverMarkup = (props: Parameters<typeof TableOfContents>[0]) =>
  renderToString(() => createComponent(TableOfContents, props));

test("the server draws a control for each heading of initialData, with its offset and none active, so nothing moves on hydration", () => {
  const html = serverMarkup({
    initialData: [
      { depth: 1, value: "Guide", id: "guide" },
      { depth: 3, value: "From npm" },
    ],
  });

  expect([...html.matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map(([, text]) => text)).toEqual([
    "Guide",
    "From npm",
  ]);
  expect([...html.matchAll(/--toc-level:\s*(\d+)/g)].map(([, level]) => level)).toEqual(["0", "1"]);
  expect(html).not.toMatch(/data-active|aria-current/);
});

test("without initialData the server draws the empty list", () => {
  expect(serverMarkup({})).not.toContain("<button");
});
