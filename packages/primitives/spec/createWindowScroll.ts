import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { lateWindowEventsPass, nextTask } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

function largePage(): void {
  const spacer = document.createElement("div");
  Object.assign(spacer.style, { width: "4000px", height: "6000px" });
  document.body.append(spacer);
}

function jump(left: number, top: number): void {
  window.scrollTo({ left, top, behavior: "instant" });
}

function withScrollToRecorded(
  { replaced }: PrimitiveBrowserEnv,
  run: (asked: unknown[]) => void,
): void {
  const asked: unknown[] = [];
  const restore = replaced(window, "scrollTo", ((options: unknown) => {
    asked.push(options);
  }) as typeof window.scrollTo);
  try {
    run(asked);
  } finally {
    restore();
  }
}

export const createWindowScrollSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createWindowScroll.position.reads-at-once",
      says: "gives the window's scrollX and scrollY at its first read in a client-rendered page",
      status: "holds",
      env: "browser",
      check: ({ library, mount }) => {
        largePage();
        jump(30, 60);
        const [position] = mount(() => library.createWindowScroll());
        expect(position()).toEqual({ x: 30, y: 60 });
      },
    },
    {
      id: "createWindowScroll.position.follows-scrolls",
      says: "follows the window as it scrolls",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, engineWait }) => {
        largePage();
        const [position] = mount(() => library.createWindowScroll());
        jump(40, 200);
        await expect.poll(position, engineWait).toEqual({ x: 40, y: 200 });
        jump(0, 90);
        await expect.poll(position, engineWait).toEqual({ x: 0, y: 90 });
      },
    },
    {
      id: "createWindowScroll.position.read-again-on-resize",
      says: "reads the position again on a resize of the window, and keeps the same object when the position is equal",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, replaced }) => {
        await lateWindowEventsPass();
        const [position] = mount(() => library.createWindowScroll());
        const resize = async () => {
          window.dispatchEvent(new Event("resize"));
          await nextTask();
          flush();
        };
        const first = position();
        await resize();
        expect(position()).toBe(first);
        const restore = replaced(window, "scrollY", 70);
        try {
          await resize();
          expect(position()).toEqual({ x: 0, y: 70 });
        } finally {
          restore();
        }
      },
    },
    {
      id: "createWindowScroll.command.scrolls-to-the-given-axes",
      says: "asks the window for a smooth scroll to each axis given as a number, and for no other axis",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [, scrollTo] = env.mount(() => env.library.createWindowScroll());
        withScrollToRecorded(env, (asked) => {
          scrollTo({ x: 10, y: 20 });
          scrollTo({ x: 10 });
          scrollTo({ y: 0 });
          scrollTo({});
          expect(asked).toEqual([
            { behavior: "smooth", left: 10, top: 20 },
            { behavior: "smooth", left: 10 },
            { behavior: "smooth", top: 0 },
            { behavior: "smooth" },
          ]);
        });
      },
    },
    {
      id: "createWindowScroll.command.ends-with-its-owner",
      says: "scrolls nothing once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) => {
        const [, scrollTo] = env.mount(() => env.library.createWindowScroll());
        withScrollToRecorded(env, (asked) => {
          scrollTo({ y: 10 });
          env.unmount();
          scrollTo({ y: 20 });
          expect(asked).toEqual([{ behavior: "smooth", top: 10 }]);
        });
      },
    },
    {
      id: "createWindowScroll.lifecycle.dispose-stops-following",
      says: "stops following the window once its owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, unmount, record, witnessed }) => {
        largePage();
        await lateWindowEventsPass();
        const [position] = mount(() => library.createWindowScroll());
        const scrolls = record(window, "scroll");
        expect(position()).toEqual({ x: 0, y: 0 });
        unmount();
        jump(0, 200);
        await witnessed(scrolls, (seen) => seen.length > 0, "the scroll event");
        expect(position()).toEqual({ x: 0, y: 0 });
      },
    },
    {
      id: "createWindowScroll.server.loading-value",
      says: "is { x: 0, y: 0 } on the server, where scrollTo does nothing and no browser resource is read",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const [position, scrollTo] = env.library.createWindowScroll();
          scrollTo({ y: 10 });
          see(position());
        });
        expect(read).toEqual({ touched: [], seen: [{ x: 0, y: 0 }] });
      },
    },
  ],
};
