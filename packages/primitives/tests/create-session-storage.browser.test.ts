import { afterEach, beforeEach, expect, test } from "vite-plus/test";
import { createLocalStorage, createSessionStorage } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";

const clearBoth = () => {
  localStorage.clear();
  sessionStorage.clear();
};

beforeEach(clearBoth);
afterEach(clearBoth);

test("it keeps its value in sessionStorage, apart from a createLocalStorage on the same key", () => {
  const [session, setSession] = mount(() =>
    createSessionStorage({ key: "kept", defaultValue: "default" }),
  );
  const [local] = mount(() => createLocalStorage({ key: "kept", defaultValue: "default" }));

  setSession("for this tab");
  flush();
  expect([session(), local()]).toEqual(["for this tab", "default"]);
  expect([sessionStorage.getItem("kept"), localStorage.getItem("kept")]).toEqual([
    '"for this tab"',
    '"default"',
  ]);
});
