import { createComponent, renderToString } from "@solidjs/web";
import { expect, test } from "vite-plus/test";
import { createDirection, DirectionProvider } from "#/dist/index.js";
import type { Direction } from "#/src/index.ts";

function shownOnTheServer(initialDirection?: Direction): string {
  return renderToString(() =>
    createComponent(DirectionProvider, {
      ...(initialDirection === undefined ? {} : { initialDirection }),
      get children() {
        return createComponent(() => createDirection().dir(), {});
      },
    }),
  );
}

test("the server renders initialDirection and reads no document", () => {
  expect(typeof document).toBe("undefined");
  expect(shownOnTheServer("rtl")).toBe("rtl");
  expect(shownOnTheServer("ltr")).toBe("ltr");
  expect(shownOnTheServer()).toBe("ltr");
});

test("the server renders ltr outside a provider", () => {
  expect(renderToString(() => createComponent(() => createDirection().dir(), {}))).toBe("ltr");
});
