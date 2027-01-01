import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createFullscreenDocument } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { button, engineWait } from "#/tests/support/dom.ts";

test("in the browser's own fullscreen, a click shows the page and a second one leaves it", async () => {
  const { toggle, fullscreen } = mount(() => createFullscreenDocument());
  const switcher = button("fullscreen");
  switcher.addEventListener("click", () => {
    void toggle();
  });

  await userEvent.click(switcher);
  await expect.poll(fullscreen, engineWait).toBe(true);
  expect(document.fullscreenElement).toBe(document.documentElement);
  await userEvent.click(switcher);
  await expect.poll(fullscreen, engineWait).toBe(false);
  expect(document.fullscreenElement).toBeNull();
});

test("toggle gives a promise after dispose too", async () => {
  const { toggle } = mount(() => createFullscreenDocument());
  unmount();
  const toggled = toggle();

  expect(toggled).toBeInstanceOf(Promise);
  expect(await toggled).toBeUndefined();
});
