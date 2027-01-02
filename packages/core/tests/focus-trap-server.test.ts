import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import type * as Library from "#/src/index.ts";

const { FocusTrap } = (await import("#/dist/index.js")) as typeof Library;

test("a FocusTrap renders its child on the server", () => {
  expect(renderToString(() => createComponent(FocusTrap, { children: "Trapped" }))).toBe("Trapped");
});
