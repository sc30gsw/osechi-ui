import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

function scroller(): { root: HTMLElement; near: HTMLElement; far: HTMLElement } {
  const root = document.createElement("div");
  root.style.cssText = "position: relative; height: 100px; width: 100px; overflow: auto";
  const at = (top: number) => {
    const element = document.createElement("div");
    element.style.cssText = `position: absolute; top: ${top}px; height: 20px; width: 20px`;
    root.append(element);
    return element;
  };
  document.body.append(root);
  return { root, near: at(0), far: at(400) };
}

export const createInViewportSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createInViewport.scroll.follows",
      says: "is false until the observer reports, true while the element is in view, and false once it scrolls out",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const { root, near } = scroller();
        const { ref, inViewport } = mount(() => library.createInViewport());
        ref(near);
        flush();
        expect(inViewport()).toBe(false);
        await expect.poll(inViewport, engineWait).toBe(true);
        root.scrollTop = 200;
        await expect.poll(inViewport, engineWait).toBe(false);
        root.scrollTop = 0;
        await expect.poll(inViewport, engineWait).toBe(true);
      },
    },
    {
      id: "createInViewport.missing-api.false",
      says: "stays false and throws nothing in a browser with no IntersectionObserver",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, replaced }) => {
        const restore = replaced(window, "IntersectionObserver", undefined);
        try {
          const { ref, inViewport } = mount(() => library.createInViewport());
          ref(scroller().near);
          flush();
          expect(inViewport()).toBe(false);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createInViewport.ref.moves",
      says: "is false at once when its ref moves, and then follows the new element",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const { root, near, far } = scroller();
        const { ref, inViewport } = mount(() => library.createInViewport());
        ref(near);
        flush();
        await expect.poll(inViewport, engineWait).toBe(true);
        ref(far);
        flush();
        expect(inViewport()).toBe(false);
        root.scrollTop = 400;
        await expect.poll(inViewport, engineWait).toBe(true);
      },
    },
    {
      id: "createInViewport.ref.element-removed",
      says: "is false as soon as its element has left the page, while its own owner lives",
      status: { until: "createInViewport 1", fails: "expected true to be false" },
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const { near } = scroller();
        const { ref, inViewport } = mount(() => library.createInViewport());
        ref(near);
        flush();
        await expect.poll(inViewport, engineWait).toBe(true);
        near.remove();
        flush();
        expect(inViewport()).toBe(false);
      },
    },
    {
      id: "createInViewport.lifecycle.dispose",
      says: "disconnects its observer when its owner is disposed",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, unmount, replaced }) => {
        let disconnected = 0;
        class Counting extends IntersectionObserver {
          override disconnect(): void {
            disconnected += 1;
            super.disconnect();
          }
        }
        const restore = replaced(window, "IntersectionObserver", Counting);
        try {
          const { ref } = mount(() => library.createInViewport());
          ref(scroller().near);
          flush();
          expect(disconnected).toBe(0);
          unmount();
          expect(disconnected).toBe(1);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createInViewport.server.initial-value",
      says: "is false on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.push(library.createInViewport().inViewport());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], [false]]);
      },
    },
  ],
};
