import { expect, onTestFinished, test } from "vite-plus/test";
import { createEyeDropper } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { replaced } from "#/tests/support/replace.ts";

test("an EyeDropper that is no class counts as missing, and open resolves with undefined", async () => {
  onTestFinished(replaced(window, "EyeDropper", {}));
  const { supported, open } = mount(() => createEyeDropper());

  expect(supported()).toBe(false);
  expect(await open()).toBeUndefined();
});

test("each open asks a new picker, since the browser's own one can be open once", async () => {
  const pickers = new Set<unknown>();
  class EyeDropper {
    open() {
      pickers.add(this);
      return Promise.resolve({ sRGBHex: "#000000" });
    }
  }
  onTestFinished(replaced(window, "EyeDropper", EyeDropper));
  const { open } = mount(() => createEyeDropper());

  await open();
  await open();
  expect(pickers.size).toBe(2);
});

test("open gives a promise after dispose too", async () => {
  const { open } = mount(() => createEyeDropper());
  unmount();
  const opened = open();

  expect(opened).toBeInstanceOf(Promise);
  expect(await opened).toBeUndefined();
});
