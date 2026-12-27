import { expect, onTestFinished, test } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";

function cover(): { readonly element: HTMLElement; readonly entered: () => number } {
  const element = document.createElement("div");
  Object.assign(element.style, { position: "fixed", inset: "0" });
  let entered = 0;
  element.addEventListener("pointerenter", () => (entered += 1));
  document.body.append(element);
  onTestFinished(() => element.remove());
  return { element, entered: () => entered };
}

test("the pointer that a test leaves on the page lies on nothing that the next test file shows", async () => {
  const before = cover();
  await userEvent.hover(before.element);
  await expect.poll(before.entered).toBe(1);
  before.element.remove();

  await commands.takePointerAway();
  const after = cover();
  for (let frame = 0; frame < 10; frame += 1) await new Promise(requestAnimationFrame);
  expect(after.element.matches(":hover")).toBe(false);
  expect(after.entered()).toBe(0);
});
