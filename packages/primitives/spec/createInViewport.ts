import { branch } from "#/spec/branch.ts";
import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { disconnectsOnDispose, scroller } from "#/spec/intersection-checks.ts";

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
        root.scrollTop = 50;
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
        const { root, near, below } = scroller();
        const { ref, inViewport } = mount(() => library.createInViewport());
        ref(near);
        flush();
        await expect.poll(inViewport, engineWait).toBe(true);
        ref(below);
        flush();
        expect(inViewport()).toBe(false);
        root.scrollTop = 70;
        await expect.poll(inViewport, engineWait).toBe(true);
      },
    },
    {
      id: "createInViewport.ref.element-removed",
      says: "is false once the branch that rendered its element is gone, while its own owner lives",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const { near } = scroller();
        const { ref, inViewport } = mount(() => library.createInViewport());
        const leave = branch(() => ref(near));
        flush();
        await expect.poll(inViewport, engineWait).toBe(true);
        leave();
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
      check: (env) => disconnectsOnDispose(env, () => env.library.createInViewport()),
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
