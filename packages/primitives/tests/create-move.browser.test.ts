import { createSignal } from "solid-js";
import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createMove } from "#/src/index.ts";
import { inArea, mouse, placedArea, taskAfterFrame } from "#/spec/pointer.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { box, press, reported } from "#/tests/support/dom.ts";

test("a real drag from the element to one outside it follows the mouse, ends at the release, and selects no text", async () => {
  const element = placedArea();
  element.textContent = "Text inside the element";
  const outside = box("Text outside the element");
  outside.style.marginTop = "300px";
  const seen: number[] = [];
  const { ref, active } = mount(() => createMove<HTMLElement>(({ y }) => seen.push(y)));
  ref(element);
  flush();

  await userEvent.pointer([{ target: element, keys: "[MouseLeft>]" }, { target: outside }]);
  await reported(() => seen.at(-1) === 1, "a position below the element");
  expect(active()).toBe(true);
  await userEvent.pointer([{ target: outside, keys: "[/MouseLeft]" }]);
  await reported(() => !active(), "the release");
  expect(document.getSelection()?.toString()).toBe("");
});

test("onScrubEnd reads the state that the last onChange set", async () => {
  const element = placedArea();
  const saved: number[] = [];
  const { ref } = mount(() => {
    const [value, setValue] = createSignal(0);
    return createMove<HTMLElement>(({ x }) => setValue(x), {
      onScrubEnd: () => saved.push(value()),
    });
  });
  ref(element);
  flush();
  mouse(element, "mousedown", inArea(0.75, 0.5));
  mouse(document, "mouseup");
  await taskAfterFrame();

  expect(saved).toEqual([0.75]);
});

test("a press of the real mouse with no move gives its position between onScrubStart and onScrubEnd", async () => {
  const element = placedArea();
  const calls: string[] = [];
  const { ref } = mount(() =>
    createMove<HTMLElement>(({ x, y }) => calls.push(`${x.toFixed(1)} ${y.toFixed(1)}`), {
      onScrubStart: (at) => calls.push(`start ${at?.x.toFixed(1)} ${at?.y.toFixed(1)}`),
      onScrubEnd: () => calls.push("end"),
    }),
  );
  ref(element);
  flush();
  await press(element);
  await reported(() => calls.includes("end"), "the end of the drag");

  expect([calls[0], calls.at(-1)]).toEqual(["start 0.5 0.5", "end"]);
  expect(new Set(calls.slice(1, -1))).toEqual(new Set(["0.5 0.5"]));
});
