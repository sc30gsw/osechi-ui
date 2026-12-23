import { branch } from "#/spec/branch.ts";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

function box(label: string): HTMLElement {
  const element = document.createElement("div");
  element.textContent = label;
  element.style.height = "40px";
  document.body.append(element);
  return element;
}

function send(element: Element, type: "mouseenter" | "mouseleave"): void {
  element.dispatchEvent(new MouseEvent(type));
}

export const createHoverSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createHover.pointer.enter-and-leave",
      says: "is false until the pointer enters the element, true while it is over it, and false once it leaves",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, hover, engineWait }) => {
        const element = box("hovered");
        const away = box("away");
        await hover(away);
        const { ref, hovered } = mount(() => library.createHover());
        ref(element);
        flush();
        expect(hovered()).toBe(false);
        await hover(element);
        await expect.poll(hovered, engineWait).toBe(true);
        await hover(away);
        await expect.poll(hovered, engineWait).toBe(false);
      },
    },
    {
      id: "createHover.attach.already-hovered",
      says: "is true as soon as its ref receives an element that is under the pointer already",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, hover, engineWait }) => {
        const element = box("hovered");
        await hover(element);
        await expect.poll(() => element.matches(":hover"), engineWait).toBe(true);
        const { ref, hovered } = mount(() => library.createHover());
        ref(element);
        flush();
        expect(hovered()).toBe(true);
      },
    },
    {
      id: "createHover.ref.moves",
      says: "is false once its ref moves to another element, and follows that element alone",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const [first, second] = [box("first"), box("second")];
        const { ref, hovered } = mount(() => library.createHover());
        ref(first);
        flush();
        send(first, "mouseenter");
        flush();
        expect(hovered()).toBe(true);
        ref(second);
        flush();
        expect(hovered()).toBe(false);
        send(first, "mouseenter");
        flush();
        expect(hovered()).toBe(false);
        send(second, "mouseenter");
        flush();
        expect(hovered()).toBe(true);
      },
    },
    {
      id: "createHover.ref.element-removed",
      says: "is false once the branch that rendered its element is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush }) => {
        const element = box("hovered");
        const { ref, hovered } = mount(() => library.createHover());
        const leave = branch(() => ref(element));
        flush();
        send(element, "mouseenter");
        flush();
        expect(hovered()).toBe(true);
        leave();
        element.remove();
        flush();
        expect(hovered()).toBe(false);
      },
    },
    {
      id: "createHover.lifecycle.dispose",
      says: "is false after its owner is disposed, and the element changes it no more",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, unmount }) => {
        const element = box("hovered");
        const { ref, hovered } = mount(() => library.createHover());
        ref(element);
        flush();
        send(element, "mouseenter");
        flush();
        expect(hovered()).toBe(true);
        unmount();
        flush();
        expect(hovered()).toBe(false);
        send(element, "mouseenter");
        flush();
        expect(hovered()).toBe(false);
      },
    },
    {
      id: "createHover.server.initial-value",
      says: "is false on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.push(library.createHover().hovered());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], [false]]);
      },
    },
  ],
};
