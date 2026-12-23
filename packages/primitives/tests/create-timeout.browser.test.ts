import { expect, test } from "vite-plus/test";
import { createTimeout } from "#/src/index.ts";
import { mount, unmount } from "#/tests/support/browser-harness.ts";
import { witnessed } from "#/tests/support/dom.ts";

test("on the browser's clock it calls once with what start was given, and calls nothing once cleared", async () => {
  const heard: string[] = [];
  const control: string[] = [];
  const kept = mount(() => createTimeout((name: string) => heard.push(name), 1));
  const cleared = mount(() => createTimeout((name: string) => heard.push(name), 1));
  const later = mount(() => createTimeout(() => control.push("control"), 30));

  kept.start("kept");
  cleared.start("cleared");
  cleared.clear();
  later.start();
  await witnessed(control, (seen) => seen.length === 1, "a later timeout");
  expect(heard).toEqual(["kept"]);
});

test("a timeout still waiting when its owner is disposed calls nothing and leaves no timer", async () => {
  const heard: string[] = [];
  const { start } = mount(() => createTimeout(() => heard.push("disposed"), 1));
  start();
  unmount();

  const control: string[] = [];
  const later = mount(() => createTimeout(() => control.push("control"), 30));
  later.start();
  await witnessed(control, (seen) => seen.length === 1, "a later timeout");
  expect(heard).toEqual([]);
});

test("a callback that needs an argument cannot take autoInvoke", () => {
  const create = () =>
    createTimeout((_name: string) => undefined, 1, {
      // @ts-expect-error autoInvoke starts the timeout with no arguments
      autoInvoke: true,
    });
  expect(create).toBeTypeOf("function");
});
