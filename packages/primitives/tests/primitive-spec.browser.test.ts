import { createSignal } from "solid-js";
import { afterEach, describe, expect, test } from "vite-plus/test";
import { page, userEvent } from "vite-plus/test/browser";
import * as built from "#/dist/index.js";
import type * as Primitives from "#/src/index.ts";
import { primitiveSpecs } from "#/spec/registry.ts";
import { flush, mount, record, unmount } from "#/tests/support/browser-harness.ts";
import { engineWait, witnessed } from "#/tests/support/dom.ts";
import { replaced } from "#/tests/support/replace.ts";

const library = built as unknown as typeof Primitives;
const defaultViewport = { width: 414, height: 896 };

afterEach(async () => {
  await page.viewport(defaultViewport.width, defaultViewport.height);
});

for (const [section, spec] of primitiveSpecs) {
  describe(`primitive specs > ${section}`, () => {
    for (const entry of spec.entries) {
      if (entry.env !== "browser") continue;
      test(entry.id, async () => {
        const run = async () => {
          await entry.check({
            library,
            viewport: (width, height) => page.viewport(width, height),
            hover: (element) => userEvent.hover(element),
            mount,
            flush,
            unmount,
            record,
            replaced,
            engineWait,
            witnessed,
            createSignal,
            keyboard: (keys) => userEvent.keyboard(keys),
            click: (element) => userEvent.click(element),
          });
        };
        if (entry.status === "holds") {
          await run();
        } else {
          expect(entry.status.fails.trim()).not.toBe("");
          await expect(run()).rejects.toThrow(entry.status.fails);
        }
      });
    }
  });
}
