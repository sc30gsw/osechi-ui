import { expect } from "vite-plus/test";
import type { PrimitiveBrowserEnv, PrimitiveSpec } from "#/spec/format.ts";
import { atScroll, type Scroll } from "#/spec/scroll.ts";
import { readOnTheServer } from "#/spec/server.ts";

async function directionsAfter(
  env: PrimitiveBrowserEnv,
  start: number,
  positions: readonly number[],
): Promise<string[]> {
  const seen: string[] = [];
  await atScroll(env, start, async (scroll) => {
    const direction = env.mount(() => env.library.createScrollDirection());
    seen.push(direction());
    for (const y of positions) {
      await scroll.to(y);
      seen.push(direction());
    }
  });
  return seen;
}

function live(
  env: PrimitiveBrowserEnv,
  run: (scroll: Scroll, direction: () => string) => Promise<void>,
): Promise<void> {
  return atScroll(env, 0, (scroll) =>
    run(
      scroll,
      env.mount(() => env.library.createScrollDirection()),
    ),
  );
}

export const createScrollDirectionSpec: PrimitiveSpec = {
  entries: [
    {
      id: "createScrollDirection.direction.unknown-until-the-first-scroll",
      says: "is unknown until the window scrolls",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await directionsAfter(env, 100, [])).toEqual(["unknown"]);
      },
    },
    {
      id: "createScrollDirection.direction.follows-each-turn",
      says: "is down after a scroll to a larger position and up after one to a smaller, at each turn",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await directionsAfter(env, 0, [100, 50, 150])).toEqual([
          "unknown",
          "down",
          "up",
          "down",
        ]);
      },
    },
    {
      id: "createScrollDirection.direction.starts-from-the-position-at-mount",
      says: "compares the first scroll with the position the page had when it went live",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await directionsAfter(env, 500, [400])).toEqual(["unknown", "up"]);
      },
    },
    {
      id: "createScrollDirection.direction.kept-by-an-unchanged-position",
      says: "keeps the direction when a scroll event leaves the vertical position where it was",
      status: "holds",
      env: "browser",
      check: async (env) => {
        expect(await directionsAfter(env, 0, [100, 100, 40, 40])).toEqual([
          "unknown",
          "down",
          "down",
          "up",
          "up",
        ]);
      },
    },
    {
      id: "createScrollDirection.resize.tracks-the-position",
      says: "keeps the direction through scrolls while a resize settles, and measures the next scroll from where they left the page",
      status: "holds",
      env: "browser",
      check: (env) =>
        live(env, async (scroll, direction) => {
          await scroll.to(1000);
          await scroll.resize();
          await scroll.to(900);
          await scroll.to(1500);
          expect(direction()).toBe("down");
          await scroll.to(700);
          expect(direction()).toBe("down");
          await scroll.settled();
          await scroll.to(750);
          expect(direction()).toBe("down");
          await scroll.to(740);
          expect(direction()).toBe("up");
        }),
    },
    {
      id: "createScrollDirection.resize.baseline-read-at-settle",
      says: "reads the position again when a resize settles, so a move the resize made without a scroll event turns nothing",
      status: "holds",
      env: "browser",
      check: (env) =>
        live(env, async (scroll, direction) => {
          await scroll.to(100);
          await scroll.resize();
          scroll.moveSilently(500);
          await scroll.settled();
          await scroll.to(450);
          expect(direction()).toBe("up");
        }),
    },
    {
      id: "createScrollDirection.lifecycle.dispose-stops-following",
      says: "stops following the window once its owner is disposed",
      status: "holds",
      env: "browser",
      check: (env) =>
        live(env, async (scroll, direction) => {
          await scroll.to(100);
          env.unmount();
          await scroll.to(50);
          expect(direction()).toBe("down");
        }),
    },
    {
      id: "createScrollDirection.server.loading-value",
      says: "is unknown on the server, where it reads no browser resource",
      status: "holds",
      env: "server",
      check: (env) => {
        const read = readOnTheServer(env, (see) => {
          see(env.library.createScrollDirection()());
        });
        expect(read).toEqual({ touched: [], seen: ["unknown"] });
      },
    },
  ],
};
