import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createFullscreenElement } from "#/src/index.ts";
import { flush, mount, record } from "#/tests/support/browser-harness.ts";
import { box, button, engineWait, reported } from "#/tests/support/dom.ts";

test("in the browser's own fullscreen, a click shows the element, and it turns false when the element leaves the page with what holds it", async () => {
  const element = box("picture");
  const holder = box("holder");
  holder.append(element);
  const opener = button("enlarge", element);
  const { ref, toggle, fullscreen } = mount(() => createFullscreenElement<HTMLElement>());
  ref(element);
  flush();
  opener.addEventListener("click", () => {
    void toggle();
  });

  await userEvent.click(opener);
  await expect.poll(fullscreen, engineWait).toBe(true);
  expect(document.fullscreenElement).toBe(element);
  holder.remove();
  await expect.poll(fullscreen, engineWait).toBe(false);
  await reported(() => document.fullscreenElement === null, "the page out of fullscreen");
});

test("without a user gesture, toggle rejects with the browser's error and the value stays false", async () => {
  const element = box("picture");
  const refused = record(document, "fullscreenerror");
  const { ref, toggle, fullscreen } = mount(() => createFullscreenElement<HTMLElement>());
  ref(element);
  flush();
  element.remove();

  await expect(toggle()).rejects.toThrow(TypeError);
  await reported(() => refused.length === 1, "the refusal");
  expect(fullscreen()).toBe(false);
});
