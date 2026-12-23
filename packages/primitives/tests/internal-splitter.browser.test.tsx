import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { flush } from "#/tests/support/browser-harness.ts";
import { halves, logged, pointerAt, pressed } from "#/tests/support/splitter-panes.tsx";

test("in pixels a fixed pane reads its size from the container, and again when the container resizes", async () => {
  const { splitter, container, value } = logged({
    panels: [{ defaultSize: 25 }, { defaultSize: "200px", min: "100px" }, { defaultSize: 75 }],
  });

  expect(splitter.pixelMode()).toBe(true);
  await expect.poll(() => [value(0), value(1)]).toEqual(["200", "200"]);
  container.style.width = "600px";
  await expect.poll(() => [value(0), value(1)]).toEqual(["100", "200"]);
});

test("in pixels a key and a drag write each pane in its own unit", () => {
  const { splitter, handle } = logged({
    panels: [{ defaultSize: "200px" }, { defaultSize: 100 }],
    step: "10px",
  });

  pressed(handle(), "ArrowRight");
  expect(splitter.sizes()).toEqual(["210px", 79]);
  pointerAt("pointerdown", handle(), 100);
  pointerAt("pointerup", document, 150);
  flush();
  expect(splitter.sizes()).toEqual(["260px", 74]);
});

test("another number of panes gives each its default size, and a drag across the change resizes nothing", () => {
  const [panels, setPanels] = createSignal(halves);
  const { splitter, handle, calls } = logged({ panels });
  splitter.setSizes([30, 70]);
  flush();

  pointerAt("pointerdown", handle(), 100);
  setPanels([{ defaultSize: 20 }, { defaultSize: 20 }, { defaultSize: 60 }]);
  flush();
  pointerAt("pointerup", document, 300);
  flush();
  expect(splitter.sizes()).toEqual([20, 20, 60]);
  expect(calls).toEqual([
    ["sizes", 30, 70],
    ["start", 0],
    ["end", 0, 20, 20, 60],
  ]);
});

test("a mouse that drags has its pointer captured by the handle, and selects no text meanwhile", async () => {
  const { handle, container, calls } = logged({ panels: halves });
  const text = document.createElement("p");
  text.textContent = "Text that a drag would select.";
  container.append(text);
  const captured: string[] = [];
  handle().addEventListener("gotpointercapture", () => captured.push("got"));
  const selection = () => new Event("selectstart", { bubbles: true, cancelable: true });

  await userEvent.pointer([{ target: handle(), keys: "[MouseLeft>]" }, { target: text }]);
  await expect.poll(() => captured).toEqual(["got"]);
  expect(text.dispatchEvent(selection())).toBe(false);
  await userEvent.pointer([{ target: text, keys: "[/MouseLeft]" }]);
  await expect.poll(() => calls.at(-1)?.[0]).toBe("end");
  expect(text.dispatchEvent(selection())).toBe(true);
});
