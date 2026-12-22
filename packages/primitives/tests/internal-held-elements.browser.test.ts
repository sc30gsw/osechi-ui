import { createMemo, createRenderEffect, createRoot, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createHeldElements } from "#/src/internal-held-elements.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";

test("the element of the latest call that still holds is last", () => {
  const [a, b] = [box("a"), box("b")];
  const [ref, elements] = mount(() => createHeldElements<HTMLElement>());
  const branch = (element: HTMLElement) =>
    createRoot((dispose) => {
      ref(element);
      return dispose;
    });

  branch(a);
  const leaveB = branch(b);
  flush();
  expect(elements()).toEqual([a, b]);
  const leaveA = branch(a);
  flush();
  expect(elements()).toEqual([b, a]);
  leaveA();
  flush();
  expect(elements()).toEqual([a, b]);
  leaveB();
  flush();
  expect(elements()).toEqual([a]);
});

test("a computation that runs again and waits for an answer keeps what it still shows, until the answer lands", async () => {
  const answers = { x: Promise.withResolvers<string>(), y: Promise.withResolvers<string>() };
  const [name, setName] = createSignal<"x" | "y">("x");
  const [ref, elements] = mount(() => createHeldElements<HTMLElement>());
  const dispose = createRoot((end) => {
    const answer = createMemo(() => answers[name()].promise);
    createRenderEffect(
      () => {
        ref(box(name()));
        return answer();
      },
      () => undefined,
    );
    return end;
  });
  const held = () => elements().map((element) => element.textContent);

  flush();
  answers.x.resolve("x");
  await expect.poll(held, engineWait).toEqual(["x"]);
  setName("y");
  flush();
  expect(held()).toEqual(["x"]);
  answers.y.resolve("y");
  await expect.poll(held, engineWait).toEqual(["y"]);
  dispose();
  flush();
  expect(held()).toEqual([]);
});
