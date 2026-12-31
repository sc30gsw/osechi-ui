import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createThrottledEffect } from "#/src/index.ts";
import { flush, mount, unmount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";

test("with the browser's own timers, it runs at once and then for the last change, and cleans up when the component goes", async () => {
  const [query, setQuery] = createSignal("t");
  const seen: string[] = [];
  mount(() =>
    createThrottledEffect(
      query,
      (text) => {
        seen.push(`open ${text}`);
        return () => void seen.push(`close ${text}`);
      },
      20,
    ),
  );
  flush();
  for (const text of ["te", "tea"]) {
    setQuery(text);
    flush();
  }
  expect(seen).toEqual(["open t"]);
  await expect.poll(() => seen, engineWait).toEqual(["open t", "close t", "open tea"]);
  unmount();
  expect(seen).toEqual(["open t", "close t", "open tea", "close tea"]);
});
