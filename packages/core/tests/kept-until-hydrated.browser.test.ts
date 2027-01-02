import { expect, test } from "vite-plus/test";
import { serverPage } from "#/tests/server-page.ts";

test("what the server keeps hidden for the tooltips of a RingProgress leaves the page once it hydrates", async () => {
  const { host, hydrate } = await serverPage("RingProgress", {
    sections: [{ value: 40, color: "blue", tooltip: "Documents" }],
  });
  expect(host.querySelectorAll("span[hidden]").length).toBe(1);
  hydrate();
  await expect.poll(() => host.querySelectorAll("span[hidden]").length).toBe(0);
});
