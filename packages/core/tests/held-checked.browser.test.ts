import { createRoot, createSignal, flush } from "solid-js";
import { expect, test } from "vite-plus/test";
import { createHeldChecked } from "#/src/held-checked.ts";

test("each write of the app shows its state on the input again, also one that leaves it unchecked", () => {
  const [picked, setPicked] = createSignal<readonly string[]>([]);
  const input = document.createElement("input");
  input.type = "checkbox";
  const dispose = createRoot((end) => {
    createHeldChecked(
      () => picked().includes("a"),
      () => false,
    ).ref(input);
    return end;
  });
  flush();
  input.checked = true;

  setPicked(["b"]);
  flush();

  expect(input.checked).toBe(false);
  dispose();
});
