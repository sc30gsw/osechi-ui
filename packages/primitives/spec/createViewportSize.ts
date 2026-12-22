import { expect } from "vite-plus/test";
import type { PrimitiveSpec } from "#/spec/format.ts";
import { lateWindowEventsPass, nextTask } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

export const createViewportSizeSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createViewportSize.browser.reads-at-once",
      says: "gives the window's innerWidth and innerHeight at its first read in a client-rendered page",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, viewport }) => {
        await viewport(500, 400);
        const size = mount(() => library.createViewportSize());
        expect([size.width(), size.height()]).toEqual([500, 400]);
      },
    },
    {
      id: "createViewportSize.browser.follows-resize",
      says: "follows the viewport as the window is resized",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, viewport, engineWait }) => {
        const size = mount(() => library.createViewportSize());
        await viewport(520, 410);
        await expect.poll(() => [size.width(), size.height()], engineWait).toEqual([520, 410]);
      },
    },
    {
      id: "createViewportSize.browser.follows-orientation-change",
      says: "reads the viewport again on an orientationchange event",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, flush, replaced }) => {
        await lateWindowEventsPass();
        const size = mount(() => library.createViewportSize());
        const restore = replaced(window, "innerWidth", 321);
        try {
          window.dispatchEvent(new Event("orientationchange"));
          await nextTask();
          flush();
          expect(size.width()).toBe(321);
        } finally {
          restore();
        }
      },
    },
    {
      id: "createViewportSize.missing-api.reads-zero",
      says: "gives 0 for a side the browser leaves out",
      status: "holds",
      env: "browser",
      check: ({ library, mount, replaced }) => {
        const restores = [
          replaced(window, "innerWidth", undefined),
          replaced(window, "innerHeight", undefined),
        ];
        try {
          const size = mount(() => library.createViewportSize());
          expect([size.width(), size.height()]).toEqual([0, 0]);
        } finally {
          for (const restore of restores) restore();
        }
      },
    },
    {
      id: "createViewportSize.lifecycle.dispose-stops-following",
      says: "stops following the viewport once its owner is disposed",
      status: "holds",
      env: "browser",
      check: async ({ library, mount, unmount, viewport, record, witnessed }) => {
        await viewport(500, 400);
        await lateWindowEventsPass();
        const size = mount(() => library.createViewportSize());
        const resizes = record(window, "resize");
        expect(size.width()).toBe(500);
        unmount();
        await viewport(520, 410);
        await witnessed(resizes, (seen) => seen.length > 0, "the resize event");
        expect(size.width()).toBe(500);
      },
    },
    {
      id: "createViewportSize.server.loading-value",
      says: "is 0 by 0 on the server, where it reads no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          const { width, height } = env.library.createViewportSize();
          see(width(), height());
        });
        expect(read).toEqual({ touched: [], seen: [0, 0] });
      },
    },
  ],
};
