import { expect, test } from "vite-plus/test";
import { userEvent } from "vite-plus/test/browser";
import { createRadialMove } from "#/src/index.ts";
import { placedArea } from "#/spec/pointer.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { box, reported } from "#/tests/support/dom.ts";

test("a real drag from the element to one below it turns to the angle there, ends at the release, selects no text and leaves focus on the element", async () => {
  const element = placedArea();
  element.tabIndex = 0;
  element.textContent = "Text inside the element";
  const below = box("Text below the element");
  Object.assign(below.style, { position: "fixed", left: "40px", top: "300px", width: "200px" });
  below.style.boxSizing = "border-box";
  const ended: number[] = [];
  const { ref, active } = mount(() =>
    createRadialMove<HTMLElement>(() => undefined, {
      step: 1,
      onChangeEnd: (value) => ended.push(value),
    }),
  );
  ref(element);
  flush();

  await userEvent.pointer([{ target: element, keys: "[MouseLeft>]" }, { target: below }]);
  expect(active()).toBe(true);
  await userEvent.pointer([{ target: below, keys: "[/MouseLeft]" }]);
  await reported(() => !active(), "the release");
  expect(ended).toEqual([180]);
  expect(document.getSelection()?.toString()).toBe("");
  expect(document.activeElement).toBe(element);
});
