import { expect, test } from "vite-plus/test";
import { serverPage } from "#/tests/server-page.ts";

test("the page of the server names an open Drawer by its title and describes it by its body, before the page hydrates", async () => {
  const { host } = await serverPage("Drawer", {
    opened: true,
    label: "Rename",
    children: "Type the new name.",
    withinPortal: false,
  });
  const dialog = host.querySelector("[role=dialog]");
  const textOf = (attribute: string) =>
    host.querySelector(`[id="${dialog?.getAttribute(attribute)}"]`)?.textContent;
  expect(textOf("aria-labelledby")).toBe("Rename");
  expect(textOf("aria-describedby")).toBe("Type the new name.");
});
