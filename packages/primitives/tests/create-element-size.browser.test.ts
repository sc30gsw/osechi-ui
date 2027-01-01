import { expect, test } from "vite-plus/test";
import { createElementSize } from "#/src/index.ts";
import { flush, mount } from "#/tests/support/browser-harness.ts";
import { box, engineWait } from "#/tests/support/dom.ts";

test("width and height are those of the box createResizeObserver reports, 0 until it does", async () => {
  const size = mount(() => createElementSize<HTMLElement>({ box: "border-box" }));
  const element = box("sized");
  Object.assign(element.style, { width: "80px", height: "30px", padding: "5px" });
  expect([size.width(), size.height()]).toEqual([0, 0]);

  size.ref(element);
  flush();
  await expect.poll(() => [size.width(), size.height()], engineWait).toEqual([90, 40]);
});

test("an element that a template still holds is measured once it is on the page", async () => {
  const size = mount(() => createElementSize<HTMLElement>({ box: "border-box" }));
  const template = document.createElement("template");
  template.innerHTML = '<div style="width: 80px; height: 30px"></div>';
  const element = template.content.firstElementChild as HTMLElement;
  size.ref(element);
  flush();
  box("its place").append(element);
  await expect.poll(() => [size.width(), size.height()], engineWait).toEqual([80, 30]);
});
