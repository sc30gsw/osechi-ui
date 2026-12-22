import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";

function scroller(): { root: HTMLElement; near: HTMLElement; below: HTMLElement } {
  const root = document.createElement("div");
  root.style.cssText = "position: relative; height: 100px; width: 100px; overflow: auto";
  const at = (top: number) => {
    const element = document.createElement("div");
    element.style.cssText = `position: absolute; top: ${top}px; height: 20px; width: 20px`;
    root.append(element);
    return element;
  };
  document.body.append(root);
  return { root, near: at(0), below: at(150) };
}

export const createIntersectionSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createIntersection.entry.latest",
      says: "is null until the observer reports, then the newest entry of its element",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const { root, near } = scroller();
        const { ref, entry } = mount(() => library.createIntersection());
        ref(near);
        flush();
        expect(entry()).toBe(null);
        await expect.poll(() => entry()?.target, engineWait).toBe(near);
        expect(entry()?.isIntersecting).toBe(true);
        root.scrollTop = 50;
        await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(false);
      },
    },
    {
      id: "createIntersection.options.equal-keeps-entry",
      says: "keeps its entry and its observer when the options are read again with the same values, for a list and for a number",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait, createSignal, replaced }) => {
        for (const threshold of [[0, 0.5, 1], 0.5]) {
          const { root, near } = scroller();
          const [options, setOptions] = createSignal<IntersectionObserverInit>({ threshold });
          const { ref, entry } = mount(() => library.createIntersection(options));
          ref(near);
          flush();
          await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(true);
          const before = entry();
          let built = 0;
          class Counting extends IntersectionObserver {
            override observe(target: Element): void {
              built += 1;
              super.observe(target);
            }
          }
          const restore = replaced(window, "IntersectionObserver", Counting);
          try {
            setOptions({ threshold: Array.isArray(threshold) ? [...threshold] : threshold });
            flush();
          } finally {
            restore();
          }
          expect(built).toBe(0);
          expect(entry()).toBe(before);
          root.scrollTop = 50;
          await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(false);
        }
      },
    },
    {
      id: "createIntersection.options.undefined-is-absent",
      says: "keeps its entry when an option left out is given as undefined, and the reverse",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait, createSignal }) => {
        const { near } = scroller();
        const [options, setOptions] = createSignal<IntersectionObserverInit | undefined>(undefined);
        const { ref, entry } = mount(() => library.createIntersection(options));
        ref(near);
        flush();
        await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(true);
        const before = entry();
        for (const next of [{ root: undefined, threshold: undefined }, {}, undefined]) {
          setOptions(next);
          flush();
          expect(entry()).toBe(before);
        }
      },
    },
    {
      id: "createIntersection.options.change-resets",
      says: "goes back to null at once when threshold, root or rootMargin changes, then takes the first report made with the new options",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait, createSignal }) => {
        const { root, near } = scroller();
        const [options, setOptions] = createSignal<IntersectionObserverInit>({ threshold: [0, 1] });
        const { ref, entry } = mount(() => library.createIntersection(options));
        ref(near);
        flush();
        await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(true);
        for (const next of [
          { threshold: [0, 0.25, 1] },
          { threshold: [0, 0.25, 1], root },
          { threshold: [0, 0.25, 1], root, rootMargin: "10px" },
        ]) {
          setOptions(next);
          flush();
          expect(entry()).toBe(null);
          await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(true);
        }
      },
    },
    {
      id: "createIntersection.options.root-and-margin",
      says: "measures against the root it is given, grown by rootMargin",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait, createSignal }) => {
        const { root, below } = scroller();
        const [rootMargin, setRootMargin] = createSignal("0px");
        const { ref, entry } = mount(() =>
          library.createIntersection(() => ({ root, rootMargin: rootMargin() })),
        );
        ref(below);
        flush();
        await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(false);
        setRootMargin("0px 0px 100px 0px");
        flush();
        await expect.poll(() => entry()?.isIntersecting, engineWait).toBe(true);
      },
    },
    {
      id: "createIntersection.ref.moves",
      says: "goes back to null when its ref moves, then holds an entry of the new element",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const { near, below } = scroller();
        const { ref, entry } = mount(() => library.createIntersection());
        ref(near);
        flush();
        await expect.poll(() => entry()?.target, engineWait).toBe(near);
        ref(below);
        flush();
        expect(entry()).toBe(null);
        await expect.poll(() => entry()?.target, engineWait).toBe(below);
      },
    },
    {
      id: "createIntersection.ref.element-removed",
      says: "goes back to null once its element has left the page, while its own owner lives",
      status: { until: "createIntersection 1", fails: "to be null" },
      env: "browser",
      check: async ({ library, mount, flush, engineWait }) => {
        const { near } = scroller();
        const { ref, entry } = mount(() => library.createIntersection());
        ref(near);
        flush();
        await expect.poll(() => entry()?.target, engineWait).toBe(near);
        near.remove();
        flush();
        expect(entry()).toBe(null);
      },
    },
    {
      id: "createIntersection.missing-api.null",
      says: "stays null and throws nothing in a browser with no IntersectionObserver",
      status: "holds",
      env: "browser",
      check: ({ library, mount, flush, replaced }) => {
        const restore = replaced(window, "IntersectionObserver", undefined);
        try {
          const { ref, entry } = mount(() => library.createIntersection());
          ref(scroller().near);
          flush();
          expect(entry()).toBe(null);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createIntersection.lifecycle.dispose",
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
          const { ref } = mount(() => library.createIntersection());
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
      id: "createIntersection.server.initial-value",
      says: "is null on the server and reads no browser global there",
      status: "holds",
      env: "server",
      check: ({ library, render, browserResourcesReadDuring }) => {
        const read: unknown[] = [];
        const touched = browserResourcesReadDuring(() => {
          render(() => {
            read.push(library.createIntersection({ threshold: 0.5 }).entry());
            return "";
          });
        });
        expect([touched, read]).toEqual([[], [null]]);
      },
    },
  ],
};
