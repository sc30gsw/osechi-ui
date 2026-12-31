import { expect, expectTypeOf, test } from "vite-plus/test";
import { createBroadcastChannel } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { engineWait } from "#/tests/support/dom.ts";

test("a message from another document of the origin reaches data, with the type the caller gives", async () => {
  const { data, post } = mount(() => createBroadcastChannel<{ page: number }>("osechi-frame"));
  expectTypeOf(data).returns.toEqualTypeOf<{ page: number } | undefined>();
  expectTypeOf(post).parameter(0).toEqualTypeOf<{ page: number }>();
  const frame = document.body.appendChild(document.createElement("iframe"));
  const inner = frame.contentWindow as (Window & typeof globalThis) | null;
  if (inner === null) throw new Error("the frame has no window");
  const theirs = new inner.BroadcastChannel("osechi-frame");
  const heard: unknown[] = [];
  theirs.addEventListener("message", ({ data: message }) => heard.push(message));

  theirs.postMessage({ page: 2 });
  await expect
    .poll(() => {
      flush();
      return data();
    }, engineWait)
    .toEqual({ page: 2 });
  post({ page: 3 });
  await expect.poll(() => heard, engineWait).toEqual([{ page: 3 }]);
  theirs.close();
  frame.remove();
});

test("without a type for its messages, data is unknown, so the caller checks a message before using it", () => {
  const { data } = mount(() => createBroadcastChannel("osechi-unknown"));
  expectTypeOf(data).returns.toBeUnknown();
});
