import { render } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { Affix } = (await import("#/dist/index.js")) as typeof Library;

test("an Affix in its portal writes none of its own props on its root", () => {
  const host = document.body.appendChild(document.createElement("div"));
  const dispose = render(() => <Affix data-testid="affix">Top</Affix>, host);
  const root = document.querySelector('[data-testid="affix"]') as HTMLElement;
  expect(host.contains(root), "beside the page").toBe(false);
  expect(root.hasAttribute("withinportal")).toBe(false);
  dispose();
  host.remove();
});
