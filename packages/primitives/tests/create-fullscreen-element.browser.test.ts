import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createFullscreenElement } from "#/src/index.ts";
import { flush, mount, record, unmount } from "#/tests/support/browser-harness.ts";
import { attached, box, button, engineWait, reported } from "#/tests/support/dom.ts";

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

test("while its ref has no element, toggle gives a promise that rejects, and after dispose one that does nothing", async () => {
  const { toggle } = mount(() => createFullscreenElement<HTMLElement>());

  await expect(toggle()).rejects.toThrow(TypeError);
  unmount();
  await expect(toggle()).resolves.toBeUndefined();
});

test("for an element in a frame, toggle leaves the fullscreen of the frame's own document", async () => {
  const frame = attached(document.createElement("iframe"));
  const inner = frame.contentDocument as Document;
  const element = attached(inner.createElement("figure"), inner.body);
  const { ref, toggle } = mount(() => createFullscreenElement<HTMLElement>());
  ref(element);
  flush();
  const exits: string[] = [];
  Object.defineProperties(inner, {
    fullscreenElement: { configurable: true, get: () => element },
    exitFullscreen: {
      configurable: true,
      value: () => {
        exits.push("frame");
        return Promise.resolve();
      },
    },
  });

  await toggle();
  expect(exits).toEqual(["frame"]);
});
