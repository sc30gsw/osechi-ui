import { createMemo, createRenderEffect, createRoot, createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createHeldElements } from "#/src/internal-held-elements.ts";
import { flush } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";

function recorded() {
  const calls: string[] = [];
  const held = new Set<HTMLElement>();
  const ref = createHeldElements<HTMLElement>(
    (element) => {
      calls.push(`hold ${element.textContent}`);
      held.add(element);
    },
    (element) => {
      calls.push(`let go ${element.textContent}`);
      held.delete(element);
    },
  );
  return { ref, calls, held: () => [...held].map((element) => element.textContent) };
}

function branchOf(ref: (element: HTMLElement) => void, element: HTMLElement): () => void {
  return createRoot((dispose) => {
    ref(element);
    return dispose;
  });
}

test("an element is held from its first call, once, until its last holder is gone", () => {
  const { ref, calls } = recorded();
  const kept = box("kept");

  const first = branchOf(ref, kept);
  const second = branchOf(ref, kept);
  expect(calls).toEqual(["hold kept"]);
  first();
  flush();
  expect(calls).toEqual(["hold kept"]);
  second();
  flush();
  expect(calls).toEqual(["hold kept", "let go kept"]);
});

test("a computation that runs again and waits for an answer keeps what it still shows, until the answer lands", async () => {
  const answers = { x: Promise.withResolvers<string>(), y: Promise.withResolvers<string>() };
  const [name, setName] = createSignal<"x" | "y">("x");
  const { ref, held } = recorded();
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

  flush();
  answers.x.resolve("x");
  await expect.poll(held, engineWait).toEqual(["x"]);
  setName("y");
  flush();
  expect(held()).toContain("x");
  answers.y.resolve("y");
  await expect.poll(held, engineWait).toEqual(["y"]);
  dispose();
  flush();
  expect(held()).toEqual([]);
});

test("an element that a waiting update takes over is never let go, until that update is given up", () => {
  const [waits, setWaits] = createSignal(false);
  const { ref, calls } = recorded();
  const kept = box("kept");
  const dispose = createRoot((end) => {
    const answer = createMemo(() => (waits() ? new Promise<string>(() => undefined) : ""));
    createRenderEffect(
      () => {
        if (waits()) ref(kept);
        return answer();
      },
      () => undefined,
    );
    return end;
  });

  const leave = branchOf(ref, kept);
  flush();
  setWaits(true);
  flush();
  leave();
  flush();
  expect(calls).toEqual(["hold kept"]);
  dispose();
  flush();
  expect(calls).toEqual(["hold kept", "let go kept"]);
});
