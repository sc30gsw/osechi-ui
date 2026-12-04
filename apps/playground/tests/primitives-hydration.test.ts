import { expect, inject, test } from "vite-plus/test";

const url = inject("playgroundUrl");

test("the server renders the regions and lines the page shows, and probes the client has not claimed yet", async () => {
  const html = await (await fetch(url)).text();

  expect(html).toMatch(/<div[^>]*class="region"[^>]*>A region that counts presses outside it/);
  expect(html).toMatch(/Presses outside the region: (?:<!--[^>]*-->)*0/);
  expect(html).toMatch(/<output[^>]*data-hydration-probe="[^"]+"/);
  expect(html).not.toMatch(/data-hydrated-as/);
});
