import { render } from "@solidjs/web";
import { createMemo, createSignal, Loading } from "solid-js";
import { expect, onTestFinished, test } from "vite-plus/test";
import { createUncontrolled } from "#/src/index.ts";
import { createRequest } from "#/src/internal-request.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { nextTask } from "#/tests/support/dom.ts";

test("a request for the value an earlier request in the same tick staged changes nothing, and the next tick starts afresh", () => {
  const request = mount(() => createRequest<string>());

  const seen = [request("a"), request("a"), request("b")];
  flush();
  seen.push(request("b"));
  expect(seen).toEqual([true, false, true, true]);
});

test("a request the consumer refuses reaches it each time it is made while the page loads what it wrote", async () => {
  const calls: string[] = [];
  const loads = Promise.withResolvers<void>();
  const [searched, setSearched] = createSignal(0);
  const host = document.createElement("div");
  const [value, setValue] = mount(() =>
    createUncontrolled({
      value: () => "0",
      onChange: (next: string) => {
        calls.push(next);
        setSearched(calls.length);
      },
    }),
  );
  const dispose = render(() => {
    const found = createMemo(() => {
      const times = searched();
      return (times === 0 ? Promise.resolve() : loads.promise).then(() => times);
    });
    return (
      <Loading fallback="loading">
        <output>{found()}</output>
      </Loading>
    );
  }, host);
  onTestFinished(dispose);
  await expect.poll(() => host.textContent).toBe("0");

  for (const _ of [1, 2, 3]) {
    setValue("1");
    await nextTask();
  }
  expect(calls).toEqual(["1", "1", "1"]);
  expect([value(), host.textContent]).toEqual(["0", "0"]);
  loads.resolve();
  await expect.poll(() => host.textContent).toBe("3");
  expect(value()).toBe("0");
});
