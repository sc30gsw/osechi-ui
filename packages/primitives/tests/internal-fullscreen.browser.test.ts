import { expect, onTestFinished, test } from "vite-plus/test";
import { fullscreenElementOf, toggleFullscreen } from "#/src/internal-fullscreen.ts";
import "#/tests/support/browser-harness.ts";
import { box } from "#/tests/support/dom.ts";
import { replaced } from "#/tests/support/replace.ts";

function pageShowing(element: Element | null, exit: () => void): void {
  onTestFinished(replaced(document, "fullscreenElement", element));
  onTestFinished(replaced(document, "exitFullscreen", exit));
}

test("one name of each request is called, the first the browser has", async () => {
  const called: string[] = [];
  const element = Object.assign(box("picture"), {
    requestFullscreen: () => called.push("requestFullscreen"),
    webkitRequestFullscreen: () => called.push("webkitRequestFullscreen"),
  });
  pageShowing(null, () => called.push("exitFullscreen"));

  await toggleFullscreen(document, element as unknown as Element);
  expect(called).toEqual(["requestFullscreen"]);
});

test("with no element to show, it asks the page to leave fullscreen", async () => {
  const called: string[] = [];
  pageShowing(null, () => called.push("exitFullscreen"));

  await toggleFullscreen(document, undefined);
  expect(called).toEqual(["exitFullscreen"]);
});

test("a page that names no fullscreen element gives none", () => {
  pageShowing(null, () => undefined);

  expect(fullscreenElementOf(document)).toBeUndefined();
});
