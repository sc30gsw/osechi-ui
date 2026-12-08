import { expect, inject, test } from "vite-plus/test";

const url = inject("playgroundUrl");

test("the server preloads the entry's stylesheet but not its script, which the page loads as a module", async () => {
  const links = (await fetch(url)).headers.get("link") ?? "";

  expect(links).toContain("as=style");
  expect(links).not.toContain("as=script");
});
