import { expect, onTestFinished, test } from "vite-plus/test";
import { commands, userEvent } from "vite-plus/test/browser";
import { startWithNoPointer } from "../../../tests/support/pointer-away.ts";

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

  await startWithNoPointer();
  const after = cover();
  for (let frame = 0; frame < 10; frame += 1) await new Promise(requestAnimationFrame);
  expect(after.element.matches(":hover")).toBe(false);
  expect(after.entered()).toBe(0);
});

function linkOverThePage(): HTMLElement {
  const link = document.createElement("a");
  link.id = "dragged";
  link.href = "#dragged";
  Object.assign(link.style, { position: "fixed", inset: "0" });
  document.body.append(link);
  onTestFinished(() => link.remove());
  return link;
}

test("the first press of a test file is heard in full, though the file before left a press open or dragged a link", async () => {
  const link = linkOverThePage();
  const dragged = async () => {
    await commands.takePointerAway();
    await commands.releasePress();
  };
  for (const ends of [() => undefined, dragged]) {
    await commands.pressOn("#dragged");
    await ends();

    await startWithNoPointer();
    const heard: string[] = [];
    const hear = ({ type }: Event) => heard.push(type);
    for (const type of ["pointerdown", "click"]) link.addEventListener(type, hear, { once: true });
    await userEvent.click(link);
    expect(heard).toEqual(["pointerdown", "click"]);
  }
});
